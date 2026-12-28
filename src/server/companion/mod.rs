//! Durable personal features, available only in serve mode.
pub(crate) mod bookorbit;
mod dashboard;
mod goal;
mod goodreads;
mod insights;
mod related;
mod review;
mod sidecar_send;
mod sync;
#[cfg(test)]
mod tests;

use crate::app::config::SiteConfig;
use crate::server::ServerState;
use crate::server::api::error::{ApiResponseError, ApiResult};
use crate::server::api::responses::error::ApiErrorCode;
use crate::store::memory::{SharedReadingDataStore, SharedSiteStore, UpdateNotifier};
use crate::store::sqlite::repo::LibraryRepository;
use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::{HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde::Deserialize;
use sqlx::SqlitePool;
use std::sync::Arc;
use tokio::sync::{Mutex, Semaphore};

pub struct Companion {
    pool: SqlitePool,
    config: SiteConfig,
    repo: LibraryRepository,
    site: SharedSiteStore,
    reading: SharedReadingDataStore,
    notifier: UpdateNotifier,
    command: Option<String>,
    send_command: Option<String>,
    bookorbit: Option<bookorbit::BookOrbitAccount>,
    gate: Arc<Semaphore>,
    live: Arc<Mutex<sync::LiveSync>>,
    goodreads_gate: Mutex<()>,
    related_gate: Mutex<()>,
}

impl Companion {
    pub async fn new(
        pool: SqlitePool,
        config: SiteConfig,
        repo: LibraryRepository,
        site: SharedSiteStore,
        reading: SharedReadingDataStore,
        notifier: UpdateNotifier,
        command: Option<String>,
        send_command: Option<String>,
        bookorbit: Option<bookorbit::BookOrbitAccount>,
    ) -> anyhow::Result<Arc<Self>> {
        sqlx::query("UPDATE sync_runs SET status = 'failed', finished_at = ?, error = 'KoShelf stopped before this sync finished.' WHERE status = 'running'")
            .bind(chrono::Utc::now().to_rfc3339()).execute(&pool).await?;
        Ok(Arc::new(Self {
            pool,
            config,
            repo,
            site,
            reading,
            notifier,
            command: command.filter(|s| !s.trim().is_empty()),
            send_command: send_command.filter(|s| !s.trim().is_empty()),
            bookorbit,
            gate: Arc::new(Semaphore::new(1)),
            live: Arc::new(Mutex::new(sync::LiveSync::default())),
            goodreads_gate: Mutex::new(()),
            related_gate: Mutex::new(()),
        }))
    }
}

pub fn routes() -> Router<ServerState> {
    Router::new()
        .route("/api/dashboard", get(dashboard))
        .route(
            "/api/related-books",
            get(related_books).post(refresh_related_books),
        )
        .route("/assets/related-covers/{asin}", get(related_cover))
        .route("/api/reading-insights", get(reading_insights))
        .route("/api/review", get(queue))
        .route("/api/review/{id}", post(review))
        .route("/api/sync", get(sync_status).post(start_sync))
        .route("/api/sync/send", post(start_send))
        .route("/api/sync/bookorbit", post(start_bookorbit))
        .route("/api/items/{id}/goodreads", get(goodreads_rating))
        .route("/api/reading-goal", get(reading_goal).put(set_reading_goal))
}

fn companion(state: &ServerState) -> ApiResult<Arc<Companion>> {
    state
        .companion
        .clone()
        .ok_or_else(ApiResponseError::not_found)
}
fn internal(error: anyhow::Error) -> ApiResponseError {
    log::error!("Companion: {error:#}");
    ApiResponseError::internal_server_error()
}
#[derive(Deserialize)]
struct ReviewQuery {
    #[serde(default)]
    hidden: bool,
}
async fn queue(
    State(state): State<ServerState>,
    Query(query): Query<ReviewQuery>,
) -> ApiResult<Json<review::ReviewQueue>> {
    Ok(Json(
        companion(&state)?
            .review_queue(query.hidden)
            .await
            .map_err(internal)?,
    ))
}
#[derive(Deserialize)]
struct ReviewRequest {
    action: review::ReviewAction,
}
async fn review(
    State(state): State<ServerState>,
    Path(id): Path<String>,
    Json(body): Json<ReviewRequest>,
) -> ApiResult<StatusCode> {
    let c = companion(&state)?;
    let annotations = c.repo.get_all_annotations().await.map_err(internal)?;
    let annotation = annotations
        .iter()
        .find(|a| a.id == id && review::is_highlight(a))
        .ok_or_else(ApiResponseError::not_found)?;
    review::record_review(
        &c.pool,
        &review::review_key(annotation),
        body.action,
        c.config.time_config.today_date(),
    )
    .await
    .map_err(internal)?;
    Ok(StatusCode::NO_CONTENT)
}
async fn sync_status(State(state): State<ServerState>) -> ApiResult<Json<sync::SyncOverview>> {
    Ok(Json(
        companion(&state)?.sync_overview().await.map_err(internal)?,
    ))
}
async fn start_sync(State(state): State<ServerState>) -> ApiResult<StatusCode> {
    companion(&state)?.start_sync().await?;
    Ok(StatusCode::ACCEPTED)
}
async fn start_send(State(state): State<ServerState>) -> ApiResult<StatusCode> {
    companion(&state)?.start_send().await?;
    Ok(StatusCode::ACCEPTED)
}
#[derive(Deserialize)]
struct BookOrbitRequest {
    item_ids: Vec<String>,
}
async fn start_bookorbit(
    State(state): State<ServerState>,
    Json(body): Json<BookOrbitRequest>,
) -> ApiResult<StatusCode> {
    companion(&state)?.start_bookorbit(body.item_ids).await?;
    Ok(StatusCode::ACCEPTED)
}

async fn dashboard(State(state): State<ServerState>) -> ApiResult<Json<dashboard::DashboardData>> {
    Ok(Json(
        companion(&state)?.dashboard().await.map_err(internal)?,
    ))
}

#[derive(Deserialize)]
struct RelatedQuery {
    page: Option<usize>,
}

async fn related_books(
    State(state): State<ServerState>,
    Query(query): Query<RelatedQuery>,
) -> ApiResult<Json<related::RelatedBooks>> {
    let companion = companion(&state)?;
    let related = if let Some(page) = query.page {
        companion.related_books_page(page).await
    } else {
        companion.related_books().await
    };
    Ok(Json(related.map_err(internal)?))
}

async fn refresh_related_books(
    State(state): State<ServerState>,
) -> ApiResult<Json<related::RelatedBooks>> {
    Ok(Json(
        companion(&state)?
            .refresh_related_books()
            .await
            .map_err(internal)?,
    ))
}

async fn related_cover(
    State(state): State<ServerState>,
    Path(asin): Path<String>,
) -> ApiResult<Response> {
    let Some((content_type, bytes)) = companion(&state)?
        .related_cover(&asin)
        .await
        .map_err(internal)?
    else {
        return Err(ApiResponseError::not_found());
    };
    let mut response = bytes.into_response();
    let content_type = HeaderValue::from_str(&content_type)
        .unwrap_or_else(|_| HeaderValue::from_static("image/jpeg"));
    response
        .headers_mut()
        .insert(header::CONTENT_TYPE, content_type);
    response.headers_mut().insert(
        header::CACHE_CONTROL,
        HeaderValue::from_static("private, max-age=86400"),
    );
    Ok(response)
}

async fn goodreads_rating(
    State(state): State<ServerState>,
    Path(id): Path<String>,
) -> ApiResult<Json<goodreads::GoodreadsRatingResponse>> {
    match companion(&state)?
        .goodreads_rating(&id)
        .await
        .map_err(internal)?
    {
        goodreads::GoodreadsLookup::Missing => Err(ApiResponseError::not_found()),
        goodreads::GoodreadsLookup::Ready(rating) => Ok(Json(rating.into())),
    }
}

async fn reading_goal(State(state): State<ServerState>) -> ApiResult<Json<goal::ReadingGoal>> {
    Ok(Json(
        companion(&state)?.reading_goal().await.map_err(internal)?,
    ))
}

async fn set_reading_goal(
    State(state): State<ServerState>,
    Json(body): Json<goal::ReadingGoalUpdate>,
) -> ApiResult<Json<goal::ReadingGoal>> {
    let target = goal::parse_target(body.target).map_err(|_| {
        ApiResponseError::bad_request_with_message(
            ApiErrorCode::InvalidQuery,
            "target must be an integer from 1 to 999",
        )
    })?;
    Ok(Json(
        companion(&state)?
            .set_reading_goal(target)
            .await
            .map_err(internal)?,
    ))
}

async fn reading_insights(
    State(state): State<ServerState>,
    Query(query): Query<insights::InsightsQuery>,
) -> ApiResult<Json<insights::ReadingInsights>> {
    Ok(Json(
        companion(&state)?
            .reading_insights(query.range)
            .await
            .map_err(internal)?,
    ))
}
