//! Related books from Audible, seeded by finished books and books at least halfway.
//!
//! Audible's catalog can list similar products. A seed is matched by title and
//! author, then that product's similar list is ranked. Books already on the
//! shelf are left out. Each suggestion is then linked to its Goodreads page.
//! The ranked list is cached so the dashboard does not ask Audible again on
//! every visit. The dashboard shows nine of those titles, across three pages.
//! A page number returns to an earlier page, and a refresh moves on to the next
//! nine. The Audible id stays on the book so the cover can still be served
//! after the link points at Goodreads.

use super::Companion;
use anyhow::{Context, Result};
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sqlx::SqlitePool;
use std::collections::{HashMap, HashSet};
use std::time::Duration as StdDuration;

use crate::store::sqlite::repo::rows::RelatedShelfBook;

const SEED_LIMIT: usize = 12;
const SUGGESTION_LIMIT: usize = 9;
const PAGE_LIMIT: usize = 3;
const POOL_LIMIT: usize = SUGGESTION_LIMIT * PAGE_LIMIT;
const PROGRESS_FLOOR: f64 = 0.5;
const HIT_TTL: Duration = Duration::days(7);
const REQUEST_GAP: StdDuration = StdDuration::from_millis(300);
const RESPONSE_GROUPS: &str = "product_desc,contributors,media,product_attrs,rating,series";
const COVER_BYTE_LIMIT: u64 = 2_000_000;
const AUDIBLE_PRODUCT_PREFIX: &str = "https://www.audible.com/pd/";
const COVER_HOSTS: &[&str] = &[
    "m.media-amazon.com",
    "images-na.ssl-images-amazon.com",
    "images.amazon.com",
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RelatedBooks {
    pub books: Vec<RelatedBook>,
    #[serde(default = "first_page")]
    pub page: usize,
    #[serde(default)]
    pub pages: usize,
}

fn first_page() -> usize {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
struct RelatedCache {
    books: Vec<RelatedBook>,
    #[serde(default)]
    offset: usize,
    #[serde(default)]
    pooled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RelatedBook {
    pub title: String,
    pub authors: Vec<String>,
    pub cover_url: Option<String>,
    pub url: String,
    #[serde(default)]
    pub asin: String,
    pub reasons: Vec<RelatedReason>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RelatedReason {
    pub id: String,
    pub title: String,
    pub kind: RelatedKind,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RelatedKind {
    Finished,
    Progress,
}

#[derive(Debug, Clone)]
pub(crate) struct ShelfBook {
    pub id: String,
    pub title: String,
    pub authors: Vec<String>,
    pub series: Option<String>,
    pub status: String,
    pub progress: Option<f64>,
    pub last_open_at: Option<String>,
}

#[derive(Debug, Clone)]
struct Seed {
    id: String,
    title: String,
    author: String,
    kind: RelatedKind,
}

#[derive(Debug, Clone)]
struct Candidate {
    asin: String,
    title: String,
    authors: Vec<String>,
    cover_url: Option<String>,
}

#[derive(sqlx::FromRow)]
struct CoverCacheRow {
    source_url: String,
    content_type: Option<String>,
    bytes: Option<Vec<u8>>,
    fetched_at: Option<String>,
}

impl Companion {
    pub async fn related_books(&self) -> Result<RelatedBooks> {
        self.load_related_books(false, None).await
    }

    pub async fn refresh_related_books(&self) -> Result<RelatedBooks> {
        self.load_related_books(true, None).await
    }

    pub async fn related_books_page(&self, page: usize) -> Result<RelatedBooks> {
        self.load_related_books(false, Some(page.max(1))).await
    }

    async fn load_related_books(
        &self,
        refresh: bool,
        requested_page: Option<usize>,
    ) -> Result<RelatedBooks> {
        let shelf = load_shelf(self).await?;
        let seeds = select_seeds(&shelf);
        if seeds.is_empty() {
            return Ok(RelatedBooks {
                books: Vec::new(),
                page: 1,
                pages: 0,
            });
        }
        let key = cache_key(&seeds);
        let now = Utc::now();
        if !refresh
            && requested_page.is_none()
            && let Some(cached) = read_cache(&self.pool, &key, now).await?
            && cached.pooled
        {
            return self.present_page(&key, cached).await;
        }

        let _guard = self.related_gate.lock().await;
        let now = Utc::now();
        if !refresh
            && requested_page.is_none()
            && let Some(cached) = read_cache(&self.pool, &key, now).await?
            && cached.pooled
        {
            return self.present_page(&key, cached).await;
        }

        let cached = read_cache(&self.pool, &key, now).await?;
        let mut cache = if let Some(mut cache) = cached.clone()
            && (cache.pooled || cache.books.len() > SUGGESTION_LIMIT)
        {
            cache.pooled = true;
            cache
        } else {
            let seeds_for_lookup = seeds.clone();
            let looked_up = tokio::task::spawn_blocking(move || lookup_seeds(&seeds_for_lookup))
                .await
                .context("Related-book lookup task failed")?;
            let answers = looked_up?;
            RelatedCache {
                books: rank_suggestions(&seeds, &answers, &shelf),
                offset: cached.as_ref().map(|cache| cache.offset).unwrap_or(0),
                pooled: true,
            }
        };
        clamp_cache(&mut cache);
        if let Some(page) = requested_page {
            cache.offset = offset_for_page(&cache.books, page);
        } else if refresh {
            cache.offset = next_offset(&cache.books, cache.offset);
        }
        write_cache(&self.pool, &key, &cache, Utc::now()).await?;
        self.present_page(&key, cache).await
    }

    async fn present_page(&self, key: &str, mut cache: RelatedCache) -> Result<RelatedBooks> {
        clamp_cache(&mut cache);
        let page = RelatedBooks {
            books: page_books(&cache.books, cache.offset),
            page: cache.offset / SUGGESTION_LIMIT + 1,
            pages: page_count(cache.books.len()),
        };
        let (shown, linked, changed) = self.link_to_goodreads(page).await?;
        if changed {
            for book in linked.books {
                if let Some(stored) = cache.books.iter_mut().find(|stored| {
                    (!book.asin.is_empty() && stored.asin == book.asin)
                        || (stored.title == book.title && stored.authors == book.authors)
                }) {
                    stored.url = book.url;
                    if stored.asin.is_empty() {
                        stored.asin = book.asin;
                    }
                }
            }
            write_cache(&self.pool, key, &cache, Utc::now()).await?;
        }
        let mut shown = self.with_local_covers(shown).await?;
        shown.page = cache.offset / SUGGESTION_LIMIT + 1;
        shown.pages = page_count(cache.books.len());
        Ok(shown)
    }

    async fn link_to_goodreads(
        &self,
        mut related: RelatedBooks,
    ) -> Result<(RelatedBooks, RelatedBooks, bool)> {
        let mut changed = false;
        for book in &mut related.books {
            if book.asin.is_empty()
                && let Some(asin) = asin_from_product_url(&book.url)
            {
                book.asin = asin;
                changed = true;
            }
        }
        let pending: Vec<usize> = related
            .books
            .iter()
            .enumerate()
            .filter(|(_, book)| !super::goodreads::is_linked_url(&book.url))
            .map(|(index, _)| index)
            .collect();
        if pending.is_empty() {
            return Ok((related.clone(), related, changed));
        }

        let _guard = self.goodreads_gate.lock().await;
        let queries: Vec<(String, Vec<String>)> = pending
            .iter()
            .map(|&index| {
                (
                    related.books[index].title.clone(),
                    related.books[index].authors.clone(),
                )
            })
            .collect();
        let answers = tokio::task::spawn_blocking(move || {
            queries
                .into_iter()
                .map(|(title, authors)| super::goodreads::lookup_show_url(&title, &authors))
                .collect::<Vec<_>>()
        })
        .await
        .context("Goodreads link lookup task failed")?;

        let mut shown = related.clone();
        for (index, (found, reached)) in pending.into_iter().zip(answers) {
            let search = super::goodreads::search_url(
                &related.books[index].title,
                &related.books[index].authors,
            );
            let link = found.unwrap_or(search);
            shown.books[index].url = link.clone();
            // A dropped connection is not a miss. Keep the previous URL in the
            // cache so the next visit can look the book up again.
            if reached {
                related.books[index].url = link;
                changed = true;
            }
        }
        Ok((shown, related, changed))
    }

    pub async fn related_cover(&self, asin: &str) -> Result<Option<(String, Vec<u8>)>> {
        if !valid_asin(asin) {
            return Ok(None);
        }
        let row: Option<CoverCacheRow> = sqlx::query_as(
            "SELECT source_url, content_type, bytes, fetched_at FROM related_cover_cache WHERE asin = ?",
        )
        .bind(asin)
        .fetch_optional(&self.pool)
        .await?;
        let Some(CoverCacheRow {
            source_url,
            content_type,
            bytes,
            fetched_at,
        }) = row
        else {
            return Ok(None);
        };
        if !allowed_cover_url(&source_url) {
            return Ok(None);
        }
        if let (Some(content_type), Some(bytes), Some(fetched_at)) =
            (content_type, bytes.as_ref(), fetched_at)
            && cover_is_fresh(&fetched_at)
            && !bytes.is_empty()
        {
            return Ok(Some((content_type, bytes.clone())));
        }

        let source = source_url.clone();
        let fetched = tokio::task::spawn_blocking(move || fetch_cover(&source))
            .await
            .context("Related-cover lookup task failed")?;
        let Some((content_type, bytes)) = fetched else {
            return Ok(None);
        };
        sqlx::query(
            "UPDATE related_cover_cache
             SET content_type = ?, bytes = ?, fetched_at = ?
             WHERE asin = ?",
        )
        .bind(&content_type)
        .bind(&bytes)
        .bind(Utc::now().to_rfc3339())
        .bind(asin)
        .execute(&self.pool)
        .await?;
        Ok(Some((content_type, bytes)))
    }

    async fn with_local_covers(&self, mut related: RelatedBooks) -> Result<RelatedBooks> {
        for book in &mut related.books {
            let Some(asin) = cover_asin(book) else {
                book.cover_url = None;
                continue;
            };
            let Some(source) = book
                .cover_url
                .as_deref()
                .filter(|url| allowed_cover_url(url))
            else {
                book.cover_url = None;
                continue;
            };
            remember_cover_source(&self.pool, &asin, source).await?;
            book.cover_url = Some(local_cover_path(&asin));
        }
        Ok(related)
    }
}

async fn load_shelf(companion: &Companion) -> Result<Vec<ShelfBook>> {
    let rows = companion.repo.related_shelf_books().await?;
    Ok(rows.into_iter().map(shelf_book).collect())
}

fn shelf_book(row: RelatedShelfBook) -> ShelfBook {
    ShelfBook {
        id: row.id,
        title: row.title,
        authors: serde_json::from_str(&row.authors_json).unwrap_or_default(),
        series: series_name(row.series_json.as_deref()),
        status: row.status,
        progress: row.progress_percentage,
        last_open_at: row.last_open_at,
    }
}

fn series_name(series_json: Option<&str>) -> Option<String> {
    let value: Value = serde_json::from_str(series_json?).ok()?;
    value
        .get("name")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .map(str::to_string)
}

fn select_seeds(shelf: &[ShelfBook]) -> Vec<Seed> {
    let mut finished: Vec<&ShelfBook> = shelf
        .iter()
        .filter(|book| book.status == "complete")
        .collect();
    finished.sort_by(|left, right| right.last_open_at.cmp(&left.last_open_at));
    let mut underway: Vec<&ShelfBook> = shelf
        .iter()
        .filter(|book| {
            book.status != "complete"
                && book
                    .progress
                    .is_some_and(|progress| progress >= PROGRESS_FLOOR)
        })
        .collect();
    underway.sort_by(|left, right| {
        right
            .progress
            .partial_cmp(&left.progress)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| right.last_open_at.cmp(&left.last_open_at))
    });

    let mut selected = Vec::new();
    let mut works = HashSet::new();
    let mut authors = HashMap::<String, usize>::new();
    let mut series = HashSet::new();
    for book in finished.into_iter().chain(underway) {
        if selected.len() >= SEED_LIMIT {
            break;
        }
        let title = book.title.trim();
        let author = book.authors.first().map(|name| name.trim()).unwrap_or("");
        if title.is_empty() || author.is_empty() {
            continue;
        }
        let work = work_key(title, author);
        let author_key = normalize(author);
        let series_key = book.series.as_deref().map(normalize).unwrap_or_default();
        if works.contains(&work) {
            continue;
        }
        if authors.get(&author_key).copied().unwrap_or(0) >= 2 {
            continue;
        }
        if !series_key.is_empty() && series.contains(&series_key) {
            continue;
        }
        works.insert(work);
        *authors.entry(author_key).or_insert(0) += 1;
        if !series_key.is_empty() {
            series.insert(series_key);
        }
        selected.push(Seed {
            id: book.id.clone(),
            title: title.to_string(),
            author: display_author(author),
            kind: if book.status == "complete" {
                RelatedKind::Finished
            } else {
                RelatedKind::Progress
            },
        });
    }
    selected
}

fn is_owned(shelf: &[ShelfBook], title: &str, authors: &[String]) -> bool {
    shelf.iter().any(|book| {
        titles_match(&book.title, title)
            && book.authors.iter().any(|owned| {
                authors
                    .iter()
                    .any(|candidate| authors_overlap(owned, candidate))
            })
    })
}

fn lookup_seeds(seeds: &[Seed]) -> Result<Vec<(usize, Vec<Candidate>)>> {
    let mut answers = Vec::new();
    let mut asked = false;
    let mut reached = false;
    for (index, seed) in seeds.iter().enumerate() {
        let Some(asin) = find_asin(seed, &mut asked, &mut reached) else {
            continue;
        };
        let Some(candidates) = fetch_similar(&asin, &mut asked, &mut reached) else {
            continue;
        };
        answers.push((index, candidates));
    }
    if !reached {
        anyhow::bail!("Audible did not answer the related-book lookup");
    }
    Ok(answers)
}

fn find_asin(seed: &Seed, asked: &mut bool, reached: &mut bool) -> Option<String> {
    let url = format!(
        "https://api.audible.com/1.0/catalog/products?title={}&author={}&num_results=5&response_groups={RESPONSE_GROUPS}&image_sizes=500",
        encode_query(&seed.title),
        encode_query(&seed.author),
    );
    let body = get_spaced(&url, asked, reached)?;
    let value: Value = serde_json::from_str(&body).ok()?;
    let products = value.get("products")?.as_array()?;
    products.iter().find_map(|product| {
        let candidate = candidate_from_product(product)?;
        if titles_match(&seed.title, &candidate.title)
            && author_matches(&seed.author, &candidate.authors)
        {
            Some(candidate.asin)
        } else {
            None
        }
    })
}

fn fetch_similar(asin: &str, asked: &mut bool, reached: &mut bool) -> Option<Vec<Candidate>> {
    let url = format!(
        "https://api.audible.com/1.0/catalog/products/{asin}/sims?num_results=25&similarity_type=RawSimilarities&response_groups={RESPONSE_GROUPS}&image_sizes=500"
    );
    let body = get_spaced(&url, asked, reached)?;
    let value: Value = serde_json::from_str(&body).ok()?;
    let products = value.get("similar_products")?.as_array()?;
    Some(
        products
            .iter()
            .filter_map(candidate_from_product)
            .filter(|candidate| candidate.asin != asin)
            .take(25)
            .collect(),
    )
}

fn candidate_from_product(product: &Value) -> Option<Candidate> {
    let asin = product.get("asin")?.as_str()?.trim();
    let title = product.get("title")?.as_str()?.trim();
    if asin.is_empty() || title.is_empty() {
        return None;
    }
    let authors = product
        .get("authors")
        .and_then(Value::as_array)
        .map(|authors| {
            authors
                .iter()
                .filter_map(|author| author.get("name").and_then(Value::as_str))
                .map(str::trim)
                .filter(|name| !name.is_empty())
                .map(str::to_string)
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    if authors.is_empty() {
        return None;
    }
    let cover_url = product
        .get("product_images")
        .and_then(|images| images.get("500"))
        .and_then(Value::as_str)
        .map(str::to_string);
    Some(Candidate {
        asin: asin.to_string(),
        title: title.to_string(),
        authors,
        cover_url,
    })
}

fn rank_suggestions(
    seeds: &[Seed],
    answers: &[(usize, Vec<Candidate>)],
    shelf: &[ShelfBook],
) -> Vec<RelatedBook> {
    let mut books: HashMap<String, (RelatedBook, f64)> = HashMap::new();
    for (seed_index, candidates) in answers {
        let Some(seed) = seeds.get(*seed_index) else {
            continue;
        };
        for (rank, candidate) in candidates.iter().enumerate() {
            let author = candidate.authors.first().map(String::as_str).unwrap_or("");
            let key = work_key(&candidate.title, author);
            if is_owned(shelf, &candidate.title, &candidate.authors) {
                continue;
            }
            let score = (25usize.saturating_sub(rank)) as f64 / 25.0;
            let entry = books.entry(key).or_insert_with(|| {
                (
                    RelatedBook {
                        title: candidate.title.clone(),
                        authors: candidate.authors.clone(),
                        cover_url: candidate.cover_url.clone(),
                        url: format!("https://www.audible.com/pd/{}", candidate.asin),
                        asin: candidate.asin.clone(),
                        reasons: Vec::new(),
                    },
                    0.0,
                )
            });
            entry.1 += score;
            if !entry.0.reasons.iter().any(|reason| reason.id == seed.id) {
                entry.0.reasons.push(RelatedReason {
                    id: seed.id.clone(),
                    title: seed.title.clone(),
                    kind: seed.kind,
                });
            }
        }
    }
    let mut ranked: Vec<(RelatedBook, f64)> = books.into_values().collect();
    ranked.sort_by(|left, right| {
        right
            .1
            .partial_cmp(&left.1)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| left.0.title.cmp(&right.0.title))
    });
    ranked
        .into_iter()
        .take(POOL_LIMIT)
        .map(|(book, _)| book)
        .collect()
}

fn page_count(len: usize) -> usize {
    if len == 0 {
        0
    } else {
        len.div_ceil(SUGGESTION_LIMIT).min(PAGE_LIMIT)
    }
}

fn offset_for_page(books: &[RelatedBook], page: usize) -> usize {
    let pages = page_count(books.len()).max(1);
    let page = page.clamp(1, pages);
    (page - 1) * SUGGESTION_LIMIT
}

fn clamp_cache(cache: &mut RelatedCache) {
    cache.books.truncate(POOL_LIMIT);
    if cache.books.is_empty() {
        cache.offset = 0;
        return;
    }
    let last = offset_for_page(&cache.books, page_count(cache.books.len()));
    cache.offset = (cache.offset / SUGGESTION_LIMIT) * SUGGESTION_LIMIT;
    if cache.offset > last {
        cache.offset = last;
    }
}

fn page_books(books: &[RelatedBook], offset: usize) -> Vec<RelatedBook> {
    if books.is_empty() {
        return Vec::new();
    }
    let start = offset.min(books.len().saturating_sub(1));
    books
        .iter()
        .skip(start)
        .take(SUGGESTION_LIMIT)
        .cloned()
        .collect()
}

fn next_offset(books: &[RelatedBook], offset: usize) -> usize {
    if books.len() <= SUGGESTION_LIMIT {
        return 0;
    }
    let next = offset.saturating_add(SUGGESTION_LIMIT);
    if next >= books.len() { 0 } else { next }
}

fn cache_key(seeds: &[Seed]) -> String {
    let mut parts: Vec<String> = seeds
        .iter()
        .map(|seed| format!("{}:{}:{:?}", seed.id, seed.title, seed.kind))
        .collect();
    parts.sort();
    format!("{:x}", md5::compute(parts.join("|")))
}

async fn read_cache(
    pool: &SqlitePool,
    key: &str,
    now: DateTime<Utc>,
) -> Result<Option<RelatedCache>> {
    let row: Option<(String, String)> =
        sqlx::query_as("SELECT payload, fetched_at FROM related_book_cache WHERE cache_key = ?")
            .bind(key)
            .fetch_optional(pool)
            .await?;
    let Some((payload, fetched_at)) = row else {
        return Ok(None);
    };
    let Ok(fetched) = DateTime::parse_from_rfc3339(&fetched_at) else {
        return Ok(None);
    };
    if now.signed_duration_since(fetched.with_timezone(&Utc)) > HIT_TTL {
        return Ok(None);
    }
    Ok(serde_json::from_str(&payload).ok())
}

async fn write_cache(
    pool: &SqlitePool,
    key: &str,
    related: &RelatedCache,
    now: DateTime<Utc>,
) -> Result<()> {
    let payload = serde_json::to_string(related)?;
    sqlx::query(
        "INSERT INTO related_book_cache (cache_key, payload, fetched_at)
         VALUES (?, ?, ?)
         ON CONFLICT(cache_key) DO UPDATE SET
            payload = excluded.payload,
            fetched_at = excluded.fetched_at",
    )
    .bind(key)
    .bind(payload)
    .bind(now.to_rfc3339())
    .execute(pool)
    .await?;
    Ok(())
}

fn valid_asin(asin: &str) -> bool {
    (8..=16).contains(&asin.len()) && asin.bytes().all(|byte| byte.is_ascii_alphanumeric())
}

fn asin_from_product_url(url: &str) -> Option<String> {
    let asin = url.strip_prefix(AUDIBLE_PRODUCT_PREFIX)?;
    valid_asin(asin).then(|| asin.to_string())
}

fn cover_asin(book: &RelatedBook) -> Option<String> {
    if valid_asin(&book.asin) {
        Some(book.asin.clone())
    } else {
        asin_from_product_url(&book.url)
    }
}

fn local_cover_path(asin: &str) -> String {
    format!("/assets/related-covers/{asin}")
}

fn allowed_cover_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    let Some((host, path)) = rest.split_once('/') else {
        return false;
    };
    COVER_HOSTS.contains(&host) && path.starts_with("images/") && !path.contains("..")
}

fn cover_is_fresh(fetched_at: &str) -> bool {
    let Ok(fetched) = DateTime::parse_from_rfc3339(fetched_at) else {
        return false;
    };
    Utc::now().signed_duration_since(fetched.with_timezone(&Utc)) <= HIT_TTL
}

async fn remember_cover_source(pool: &SqlitePool, asin: &str, source_url: &str) -> Result<()> {
    sqlx::query(
        "INSERT INTO related_cover_cache (asin, source_url)
         VALUES (?, ?)
         ON CONFLICT(asin) DO UPDATE SET
            source_url = excluded.source_url,
            content_type = CASE
                WHEN related_cover_cache.source_url = excluded.source_url
                THEN related_cover_cache.content_type
                ELSE NULL
            END,
            bytes = CASE
                WHEN related_cover_cache.source_url = excluded.source_url
                THEN related_cover_cache.bytes
                ELSE NULL
            END,
            fetched_at = CASE
                WHEN related_cover_cache.source_url = excluded.source_url
                THEN related_cover_cache.fetched_at
                ELSE NULL
            END",
    )
    .bind(asin)
    .bind(source_url)
    .execute(pool)
    .await?;
    Ok(())
}

fn fetch_cover(url: &str) -> Option<(String, Vec<u8>)> {
    if !allowed_cover_url(url) {
        return None;
    }
    let agent = ureq::Agent::config_builder()
        .timeout_global(Some(StdDuration::from_secs(12)))
        .build()
        .new_agent();
    let response = match agent
        .get(url)
        .header(
            "user-agent",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        )
        .header("accept", "image/jpeg,image/png,image/webp,image/*;q=0.8")
        .call()
    {
        Ok(response) => response,
        Err(error) => {
            log::warn!("Related-cover request failed: {error}");
            return None;
        }
    };
    let content_type = response
        .headers()
        .get("content-type")
        .and_then(|value| value.to_str().ok())
        .unwrap_or("image/jpeg")
        .split(';')
        .next()
        .unwrap_or("image/jpeg")
        .trim()
        .to_string();
    if !content_type.starts_with("image/") {
        log::warn!("Related-cover response was not an image");
        return None;
    }
    match response
        .into_body()
        .into_with_config()
        .limit(COVER_BYTE_LIMIT)
        .read_to_vec()
    {
        Ok(bytes) if !bytes.is_empty() => Some((content_type, bytes)),
        Ok(_) => None,
        Err(error) => {
            log::warn!("Related-cover response was unreadable: {error}");
            None
        }
    }
}

fn get_spaced(url: &str, asked: &mut bool, reached: &mut bool) -> Option<String> {
    if *asked {
        std::thread::sleep(REQUEST_GAP);
    }
    *asked = true;
    let body = http_get(url)?;
    *reached = true;
    Some(body)
}

fn http_get(url: &str) -> Option<String> {
    let agent = ureq::Agent::config_builder()
        .timeout_global(Some(StdDuration::from_secs(12)))
        .build()
        .new_agent();
    let response = match agent
        .get(url)
        .header(
            "user-agent",
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        )
        .header("accept", "application/json")
        .call()
    {
        Ok(response) => response,
        Err(error) => {
            log::warn!("Audible request failed: {error}");
            return None;
        }
    };
    if response.status().as_u16() == 404 {
        return Some("{\"similar_products\":[]}".into());
    }
    match response.into_body().read_to_string() {
        Ok(body) => Some(body),
        Err(error) => {
            log::warn!("Audible response was unreadable: {error}");
            None
        }
    }
}

fn encode_query(value: &str) -> String {
    let mut out = String::new();
    for byte in value.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char);
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
}

fn normalize(value: &str) -> String {
    let mut text: String = value
        .chars()
        .flat_map(char::to_lowercase)
        .map(|ch| if ch.is_alphanumeric() { ch } else { ' ' })
        .collect();
    text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    text.strip_prefix("the ").unwrap_or(&text).to_string()
}

fn work_key(title: &str, author: &str) -> String {
    format!("{}|{}", normalize(title), normalize(author))
}

fn titles_match(seed: &str, candidate: &str) -> bool {
    let seed = normalize(seed);
    let candidate = normalize(candidate);
    !seed.is_empty()
        && (seed == candidate || candidate.starts_with(&seed) || seed.starts_with(&candidate))
}

fn display_author(author: &str) -> String {
    let author = author.trim().trim_end_matches(';').trim();
    let author = author
        .strip_prefix("Dr. ")
        .or_else(|| author.strip_prefix("Dr "))
        .unwrap_or(author)
        .trim();
    if let Some((last, first)) = author.split_once(',') {
        let first = first.trim().trim_end_matches(';').trim();
        let last = last.trim();
        if !first.is_empty() && !last.is_empty() && !first.contains(',') {
            return format!("{first} {last}");
        }
    }
    author.to_string()
}

fn authors_overlap(left: &str, right: &str) -> bool {
    let left = normalize(&display_author(left));
    let right = normalize(&display_author(right));
    if left.is_empty() || right.is_empty() {
        return false;
    }
    if left == right || left.contains(&right) || right.contains(&left) {
        return true;
    }
    left.split_whitespace()
        .any(|token| token.len() >= 4 && right.split_whitespace().any(|other| other == token))
}

fn author_matches(seed: &str, authors: &[String]) -> bool {
    authors.iter().any(|author| authors_overlap(seed, author))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book(
        id: &str,
        title: &str,
        author: &str,
        status: &str,
        progress: Option<f64>,
        last_open: &str,
    ) -> ShelfBook {
        ShelfBook {
            id: id.into(),
            title: title.into(),
            authors: vec![author.into()],
            series: None,
            status: status.into(),
            progress,
            last_open_at: Some(last_open.into()),
        }
    }

    #[test]
    fn seeds_include_finished_books_and_books_at_least_halfway() {
        let shelf = vec![
            book(
                "done",
                "Finished Book",
                "Ann",
                "complete",
                Some(0.2),
                "2026-12-02",
            ),
            book(
                "half",
                "Halfway Book",
                "Bea",
                "reading",
                Some(0.5),
                "2026-12-03",
            ),
            book(
                "early",
                "Early Book",
                "Cara",
                "reading",
                Some(0.49),
                "2026-12-04",
            ),
            book(
                "held",
                "Held Book",
                "Dee",
                "abandoned",
                Some(0.8),
                "2026-12-01",
            ),
            book(
                "stopped",
                "Stopped Book",
                "Eve",
                "dnf",
                Some(0.7),
                "2026-12-05",
            ),
        ];
        let seeds = select_seeds(&shelf);
        let ids: Vec<_> = seeds.iter().map(|seed| seed.id.as_str()).collect();
        assert_eq!(ids, ["done", "held", "stopped", "half"]);
        assert_eq!(seeds[0].kind, RelatedKind::Finished);
        assert_eq!(seeds[1].kind, RelatedKind::Progress);
    }

    #[test]
    fn ranking_drops_owned_books_and_keeps_the_seed_reason() {
        let seeds = vec![Seed {
            id: "seed".into(),
            title: "Forgiveness".into(),
            author: "Osho".into(),
            kind: RelatedKind::Progress,
        }];
        let answers = vec![(
            0,
            vec![
                Candidate {
                    asin: "OWNED".into(),
                    title: "Forgiveness".into(),
                    authors: vec!["Osho".into()],
                    cover_url: None,
                },
                Candidate {
                    asin: "NEW1".into(),
                    title: "Coming Home to Yourself".into(),
                    authors: vec!["Osho".into()],
                    cover_url: Some("https://example.test/cover.jpg".into()),
                },
            ],
        )];
        let shelf = vec![book(
            "owned",
            "Forgiveness",
            "Osho",
            "reading",
            Some(0.6),
            "2026-12-01",
        )];
        let ranked = rank_suggestions(&seeds, &answers, &shelf);
        assert_eq!(ranked.len(), 1);
        assert_eq!(ranked[0].title, "Coming Home to Yourself");
        assert_eq!(ranked[0].reasons[0].kind, RelatedKind::Progress);
        assert_eq!(ranked[0].asin, "NEW1");
        assert_eq!(ranked[0].url, "https://www.audible.com/pd/NEW1");
    }

    #[test]
    fn a_refresh_moves_to_the_next_nine_suggestions() {
        let books: Vec<RelatedBook> = (0..12)
            .map(|index| RelatedBook {
                title: format!("Book {index}"),
                authors: vec!["Author".into()],
                cover_url: None,
                url: format!("https://www.audible.com/pd/B00TEST{index:02}"),
                asin: format!("B00TEST{index:02}"),
                reasons: Vec::new(),
            })
            .collect();
        let first = page_books(&books, 0);
        assert_eq!(first.len(), 9);
        assert_eq!(first[0].title, "Book 0");
        let next = next_offset(&books, 0);
        assert_eq!(next, 9);
        let second = page_books(&books, next);
        assert_eq!(
            second
                .iter()
                .map(|book| book.title.as_str())
                .collect::<Vec<_>>(),
            ["Book 9", "Book 10", "Book 11"]
        );
        assert_eq!(next_offset(&books, next), 0);
        assert_eq!(offset_for_page(&books, 1), 0);
        assert_eq!(page_count(27), 3);
        assert_eq!(page_count(28), 3);
        let pages: Vec<RelatedBook> = (0..27)
            .map(|index| RelatedBook {
                title: format!("Book {index}"),
                authors: vec!["Author".into()],
                cover_url: None,
                url: format!("https://www.audible.com/pd/B00PAGE{index:02}"),
                asin: format!("B00PAGE{index:02}"),
                reasons: Vec::new(),
            })
            .collect();
        assert_eq!(offset_for_page(&pages, 3), 18);
        assert_eq!(offset_for_page(&pages, 1), 0);
        assert_eq!(page_books(&pages, 18)[0].title, "Book 18");
        assert_eq!(page_books(&pages, 0)[0].title, "Book 0");
        let mut cache = RelatedCache {
            books: pages,
            offset: 36,
            pooled: false,
        };
        clamp_cache(&mut cache);
        assert_eq!(cache.books.len(), 27);
        assert_eq!(cache.offset, 18);
    }

    #[test]
    fn an_older_cached_suggestion_still_reads_and_keeps_its_cover_id() {
        let related: RelatedBooks = serde_json::from_str(
            r#"{"books":[{"title":"Coming Home to Yourself","authors":["Osho"],"cover_url":null,"url":"https://www.audible.com/pd/B002V8OHBW","reasons":[]}]}"#,
        )
        .expect("older cache");
        assert!(related.books[0].asin.is_empty());
        assert_eq!(cover_asin(&related.books[0]).as_deref(), Some("B002V8OHBW"));
        let linked = RelatedBook {
            url: "https://www.goodreads.com/book/show/1".into(),
            asin: "B002V8OHBW".into(),
            ..related.books[0].clone()
        };
        assert_eq!(cover_asin(&linked).as_deref(), Some("B002V8OHBW"));
    }

    #[test]
    fn last_name_first_and_a_doctor_title_still_identify_the_same_author() {
        assert_eq!(display_author("Haig, Matt"), "Matt Haig");
        assert_eq!(display_author("Dr. Robert A. Glover"), "Robert A. Glover");
        assert!(authors_overlap("Dr. Robert A. Glover", "Robert Glover"));
        assert!(author_matches("Haig, Matt", &["Matt Haig".into()]));
        let shelf = vec![book(
            "nice",
            "No More Mr. Nice Guy",
            "Dr. Robert A. Glover",
            "reading",
            Some(0.4),
            "2026-12-01",
        )];
        assert!(is_owned(
            &shelf,
            "No More Mr. Nice Guy",
            &["Robert Glover".into()]
        ));
    }

    #[test]
    fn covers_are_served_from_koshelf_and_only_amazon_image_hosts_are_fetched() {
        assert_eq!(
            asin_from_product_url("https://www.audible.com/pd/B002V8OHBW").as_deref(),
            Some("B002V8OHBW")
        );
        assert_eq!(
            local_cover_path("B002V8OHBW"),
            "/assets/related-covers/B002V8OHBW"
        );
        assert!(allowed_cover_url(
            "https://m.media-amazon.com/images/I/41JJ5RCLVXL._SL500_.jpg"
        ));
        assert!(!allowed_cover_url("https://example.test/cover.jpg"));
        assert!(!allowed_cover_url(
            "http://m.media-amazon.com/images/I/41JJ5RCLVXL._SL500_.jpg"
        ));
        assert!(asin_from_product_url("https://www.audible.com/pd/../secret").is_none());
    }
}
