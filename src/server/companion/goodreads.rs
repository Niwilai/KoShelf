//! Community rating for one book, read from Goodreads' public pages and cached.
//!
//! Goodreads no longer has a developer API. The rating is the `avgRating` on the
//! search autocomplete response, or `stats.averageRating` in the book page's
//! embedded data. A bot check or a miss is remembered so opening the book again
//! does not ask immediately. Comics are not looked up.

use super::Companion;
use crate::server::api::responses::library::{LibraryContentType, LibraryDetailItem};
use anyhow::Result;
use chrono::{DateTime, Duration, Utc};
use serde::Serialize;
use serde_json::{Map, Value};
use sqlx::SqlitePool;
use std::time::Duration as StdDuration;

const HIT_TTL: Duration = Duration::days(7);
const MISS_TTL: Duration = Duration::hours(12);
const REQUEST_GAP: StdDuration = StdDuration::from_millis(300);
const HTML_ACCEPT: &str = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
const JSON_ACCEPT: &str = "application/json,text/plain,*/*;q=0.8";

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct GoodreadsRating {
    pub book_id: String,
    pub rating: f64,
    pub rating_count: i64,
    pub url: String,
}

#[derive(Debug, Serialize)]
pub struct GoodreadsRatingResponse {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub book_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rating: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rating_count: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
}

impl From<Option<GoodreadsRating>> for GoodreadsRatingResponse {
    fn from(rating: Option<GoodreadsRating>) -> Self {
        match rating {
            Some(rating) => Self {
                book_id: Some(rating.book_id),
                rating: Some(rating.rating),
                rating_count: Some(rating.rating_count),
                url: Some(rating.url),
            },
            None => Self {
                book_id: None,
                rating: None,
                rating_count: None,
                url: None,
            },
        }
    }
}

#[derive(Debug)]
pub enum GoodreadsLookup {
    Missing,
    Ready(Option<GoodreadsRating>),
}

#[derive(Clone)]
struct BookRef {
    goodreads_id: Option<String>,
    isbn: Option<String>,
    asin: Option<String>,
    title: String,
    authors: Vec<String>,
}

#[derive(Debug)]
enum FreshCache {
    Rating(GoodreadsRating),
    Empty,
}

impl Companion {
    pub async fn goodreads_rating(&self, item_id: &str) -> Result<GoodreadsLookup> {
        let Some(item) = self.repo.get_item(item_id).await? else {
            return Ok(GoodreadsLookup::Missing);
        };
        if item.content_type != LibraryContentType::Book {
            return Ok(GoodreadsLookup::Missing);
        }
        let now = Utc::now();
        if let Some(cached) = read_fresh_cache(&self.pool, item_id, now).await? {
            return Ok(GoodreadsLookup::Ready(cached.into_rating()));
        }

        let _guard = self.goodreads_gate.lock().await;
        let now = Utc::now();
        if let Some(cached) = read_fresh_cache(&self.pool, item_id, now).await? {
            return Ok(GoodreadsLookup::Ready(cached.into_rating()));
        }

        let book = BookRef::from_item(&item);
        let (found, reached) = tokio::task::spawn_blocking(move || fetch_rating(&book))
            .await
            .unwrap_or_else(|error| {
                log::warn!("Goodreads lookup task failed: {error}");
                (None, false)
            });
        // A bot check or a dropped connection is not a miss. The next open tries again.
        if reached {
            write_cache(&self.pool, item_id, found.as_ref(), Utc::now()).await?;
        }
        Ok(GoodreadsLookup::Ready(found))
    }
}

impl FreshCache {
    fn into_rating(self) -> Option<GoodreadsRating> {
        match self {
            Self::Rating(rating) => Some(rating),
            Self::Empty => None,
        }
    }
}

impl BookRef {
    fn from_item(item: &LibraryDetailItem) -> Self {
        let identifiers: Vec<(&str, &str)> = item
            .identifiers
            .iter()
            .map(|identifier| (identifier.scheme.as_str(), identifier.value.as_str()))
            .collect();
        Self::from_parts(&item.title, item.authors.as_slice(), &identifiers)
    }

    fn from_parts(title: &str, authors: &[impl AsRef<str>], identifiers: &[(&str, &str)]) -> Self {
        let mut goodreads_id = None;
        let mut isbn = None;
        let mut asin = None;
        for (scheme, value) in identifiers {
            match scheme.to_ascii_lowercase().as_str() {
                "goodreads" => goodreads_id = goodreads_id.or_else(|| parse_goodreads_id(value)),
                "isbn" => isbn = prefer_isbn(isbn, normalize_isbn(value)),
                "amazon" | "asin" | "mobi-asin" => {
                    if asin.is_none() {
                        asin = normalize_asin(value);
                    }
                    isbn = prefer_isbn(isbn, normalize_isbn(value));
                }
                _ => {}
            }
        }
        Self {
            goodreads_id,
            isbn,
            asin,
            title: title.trim().to_string(),
            authors: authors
                .iter()
                .map(|author| author.as_ref().trim().to_string())
                .filter(|author| !author.is_empty())
                .collect(),
        }
    }
}

fn fetch_rating(book: &BookRef) -> (Option<GoodreadsRating>, bool) {
    if book.goodreads_id.is_none()
        && book.isbn.is_none()
        && book.asin.is_none()
        && book.title.is_empty()
    {
        return (None, true);
    }
    let mut asked = false;
    let mut reached = false;
    if let Some(id) = &book.goodreads_id
        && let Some(rating) = rating_from_show_page(id, &mut asked, &mut reached)
    {
        return (Some(rating), true);
    }
    if let Some(isbn) = &book.isbn
        && let Some(rating) = rating_from_autocomplete(book, isbn, true, &mut asked, &mut reached)
    {
        return (Some(rating), true);
    }
    if let Some(asin) = &book.asin
        && let Some(rating) = rating_from_autocomplete(book, asin, true, &mut asked, &mut reached)
    {
        return (Some(rating), true);
    }
    if book.title.is_empty() {
        return (None, reached);
    }
    // A one-word title matches many books. Ask with the author first, and do not
    // keep a title-only hit whose author is someone else.
    if let Some(author) = book.authors.first()
        && let Some(rating) = rating_from_autocomplete(
            book,
            &format!("{} {author}", book.title),
            false,
            &mut asked,
            &mut reached,
        )
    {
        return (Some(rating), true);
    }
    (
        rating_from_autocomplete(book, &book.title, false, &mut asked, &mut reached),
        reached,
    )
}

/// Goodreads page for a title that is not on the shelf. The Audible id is not
/// used: an identifier search keeps the first rated hit, which can be the wrong
/// book. A title and author search uses the same match as a rating lookup, and
/// a book with no rating can still be linked.
pub(crate) fn lookup_show_url(title: &str, authors: &[String]) -> (Option<String>, bool) {
    let title = title.trim();
    if title.is_empty() {
        return (None, true);
    }
    let book = BookRef {
        goodreads_id: None,
        isbn: None,
        asin: None,
        title: title.to_string(),
        authors: authors
            .iter()
            .map(|author| author.trim().to_string())
            .filter(|author| !author.is_empty())
            .collect(),
    };
    let mut asked = false;
    let mut reached = false;
    if let Some(author) = book.authors.first()
        && let Some(url) = show_url_from_autocomplete(
            &book,
            &format!("{} {author}", book.title),
            &mut asked,
            &mut reached,
        )
    {
        return (Some(url), true);
    }
    (
        show_url_from_autocomplete(&book, &book.title, &mut asked, &mut reached),
        reached,
    )
}

pub(crate) fn search_url(title: &str, authors: &[String]) -> String {
    let title = title.trim();
    let query = match authors
        .first()
        .map(|author| author.trim())
        .filter(|author| !author.is_empty())
    {
        Some(author) if !title.is_empty() => format!("{title} {author}"),
        Some(author) => author.to_string(),
        None => title.to_string(),
    };
    format!(
        "https://www.goodreads.com/search?q={}",
        encode_query(&query)
    )
}

pub(crate) fn is_linked_url(url: &str) -> bool {
    url.starts_with("https://www.goodreads.com/book/show/")
        || url.starts_with("https://www.goodreads.com/search?")
}

fn show_url_from_autocomplete(
    book: &BookRef,
    query: &str,
    asked: &mut bool,
    reached: &mut bool,
) -> Option<String> {
    let url = format!(
        "https://www.goodreads.com/book/auto_complete?format=json&q={}",
        encode_query(query)
    );
    let body = get_spaced(&url, JSON_ACCEPT, asked, reached)?;
    choose_show_url(&parse_autocomplete(&body), book)
}

fn choose_show_url(items: &[AutoItem], book: &BookRef) -> Option<String> {
    items
        .iter()
        .filter(|item| !is_derivative(&item.title_text()) || is_derivative(&book.title))
        .filter_map(|item| Some((title_score(item, book)?, item.id()?)))
        .max_by_key(|(score, _)| *score)
        .map(|(_, id)| show_url(&id))
}

fn rating_from_show_page(
    book_id: &str,
    asked: &mut bool,
    reached: &mut bool,
) -> Option<GoodreadsRating> {
    let html = get_spaced(&show_url(book_id), HTML_ACCEPT, asked, reached)?;
    rating_from_html(&html, book_id)
}

fn rating_from_autocomplete(
    book: &BookRef,
    query: &str,
    identifier_query: bool,
    asked: &mut bool,
    reached: &mut bool,
) -> Option<GoodreadsRating> {
    let url = format!(
        "https://www.goodreads.com/book/auto_complete?format=json&q={}",
        encode_query(query)
    );
    let body = get_spaced(&url, JSON_ACCEPT, asked, reached)?;
    let items = parse_autocomplete(&body);
    if let Some(rating) = choose_autocomplete(&items, book, identifier_query) {
        return Some(rating);
    }
    if !identifier_query {
        return None;
    }
    let id = items.iter().find_map(AutoItem::id)?;
    if book.goodreads_id.as_deref() == Some(id.as_str()) {
        return None;
    }
    rating_from_show_page(&id, asked, reached)
}

fn get_spaced(url: &str, accept: &str, asked: &mut bool, reached: &mut bool) -> Option<String> {
    if *asked {
        std::thread::sleep(REQUEST_GAP);
    }
    *asked = true;
    let body = http_get(url, accept)?;
    *reached = true;
    Some(body)
}

fn http_get(url: &str, accept: &str) -> Option<String> {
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
        .header("accept", accept)
        .header("accept-language", "en-US,en;q=0.9")
        .call()
    {
        Ok(response) => response,
        Err(error) => {
            log::warn!("Goodreads request failed: {error}");
            return None;
        }
    };
    let status = response.status().as_u16();
    let body = match response.into_body().read_to_string() {
        Ok(body) => body,
        Err(error) => {
            log::warn!("Goodreads response was unreadable: {error}");
            return None;
        }
    };
    if body.len() > 3_000_000 || status == 202 || is_challenge(&body) {
        log::warn!("Goodreads returned a bot check instead of the book");
        return None;
    }
    Some(body)
}

fn show_url(book_id: &str) -> String {
    format!("https://www.goodreads.com/book/show/{book_id}")
}

#[derive(Debug, serde::Deserialize)]
struct AutoItem {
    #[serde(default, rename = "bookId")]
    book_id: Option<Value>,
    #[serde(default, rename = "bookUrl")]
    book_url: Option<String>,
    #[serde(default)]
    title: Option<String>,
    #[serde(default, rename = "bookTitleBare")]
    bare_title: Option<String>,
    #[serde(default)]
    author: Option<Value>,
    #[serde(default, rename = "avgRating")]
    avg_rating: Option<Value>,
    #[serde(default, rename = "ratingsCount")]
    ratings_count: Option<Value>,
}

impl AutoItem {
    fn id(&self) -> Option<String> {
        let direct = match &self.book_id {
            Some(Value::String(value))
                if value.chars().all(|c| c.is_ascii_digit()) && !value.is_empty() =>
            {
                Some(value.clone())
            }
            Some(Value::Number(value)) => value.as_u64().map(|id| id.to_string()),
            _ => None,
        };
        direct.or_else(|| self.book_url.as_deref().and_then(id_from_show_url))
    }

    fn title_text(&self) -> String {
        self.bare_title
            .clone()
            .or_else(|| self.title.clone())
            .unwrap_or_default()
    }

    fn author_name(&self) -> Option<String> {
        match &self.author {
            Some(Value::String(name)) => Some(name.clone()),
            Some(Value::Object(map)) => map
                .get("name")
                .and_then(Value::as_str)
                .map(ToOwned::to_owned),
            _ => None,
        }
    }

    fn count(&self) -> i64 {
        self.ratings_count.as_ref().and_then(json_i64).unwrap_or(0)
    }

    fn to_rating(&self) -> Option<GoodreadsRating> {
        let book_id = self.id()?;
        let rating = json_f64(self.avg_rating.as_ref()?)?;
        if !(rating > 0.0 && rating <= 5.0) {
            return None;
        }
        Some(GoodreadsRating {
            url: show_url(&book_id),
            book_id,
            rating: round_rating(rating),
            rating_count: self.count().max(0),
        })
    }
}

fn parse_autocomplete(body: &str) -> Vec<AutoItem> {
    serde_json::from_str(body).unwrap_or_default()
}

fn choose_autocomplete(
    items: &[AutoItem],
    book: &BookRef,
    identifier_query: bool,
) -> Option<GoodreadsRating> {
    let candidates: Vec<&AutoItem> = items
        .iter()
        .filter(|item| !is_derivative(&item.title_text()) || is_derivative(&book.title))
        .filter(|item| item.to_rating().is_some())
        .collect();
    if let Some(id) = &book.goodreads_id
        && let Some(item) = candidates
            .iter()
            .find(|item| item.id().as_deref() == Some(id.as_str()))
    {
        return item.to_rating();
    }
    if identifier_query {
        return candidates.first().and_then(|item| item.to_rating());
    }
    candidates
        .into_iter()
        .filter_map(|item| Some((title_score(item, book)?, item.to_rating()?)))
        .max_by_key(|(score, _)| *score)
        .map(|(_, rating)| rating)
}

fn title_score(item: &AutoItem, book: &BookRef) -> Option<i64> {
    if !titles_match(&book.title, &item.title_text()) {
        return None;
    }
    let author = item.author_name().unwrap_or_default();
    if !book.authors.is_empty() && !authors_overlap(&author, book) {
        return None;
    }
    let mut score = 1_000_000_000;
    if authors_overlap(&author, book) {
        score += 1_000_000_000;
    }
    Some(score + item.count().clamp(0, 1_000_000))
}

/// Same title, or the same title plus a subtitle. A shared word is not enough:
/// "Forgiveness" is not "All the Forgivenesses".
fn titles_match(book_title: &str, item_title: &str) -> bool {
    let book_title = comparable_title(book_title);
    let item_title = comparable_title(item_title);
    if book_title.is_empty() || item_title.is_empty() {
        return false;
    }
    if book_title.eq_ignore_ascii_case(&item_title) {
        return true;
    }
    if title_extends(&item_title, &book_title) || title_extends(&book_title, &item_title) {
        return true;
    }
    // The shelf title can sit inside a longer Goodreads title, as with
    // "Psalm 23" and "A Shepherd Looks at Psalm 23". A single word is not a
    // phrase, so "Forgiveness" still does not match "All the Forgivenesses".
    title_contains_phrase(&item_title, &book_title)
}

fn comparable_title(title: &str) -> String {
    title
        .trim()
        .trim_start_matches(['.', '…'])
        .trim_start()
        .to_string()
}

fn title_tokens(title: &str) -> Vec<String> {
    title
        .split(|character: char| !character.is_alphanumeric())
        .filter(|token| !token.is_empty())
        .map(|token| token.to_lowercase())
        .collect()
}

fn title_contains_phrase(longer: &str, shorter: &str) -> bool {
    let needle = title_tokens(shorter);
    let haystack = title_tokens(longer);
    if needle.len() < 2 || haystack.len() < needle.len() {
        return false;
    }
    haystack
        .windows(needle.len())
        .any(|window| window == needle.as_slice())
}

fn title_extends(longer: &str, shorter: &str) -> bool {
    let longer = longer.to_lowercase();
    let shorter = shorter.to_lowercase();
    let Some(rest) = longer.strip_prefix(&shorter) else {
        return false;
    };
    let rest = rest.trim_start();
    rest.starts_with([':', '-', '(', '/'])
}

fn authors_overlap(item_author: &str, book: &BookRef) -> bool {
    let item_author = normalize(item_author);
    if item_author.is_empty() {
        return false;
    }
    book.authors.iter().any(|author| {
        author
            .split_whitespace()
            .map(normalize)
            .any(|token| token.len() >= 4 && item_author.contains(&token))
    })
}

fn rating_from_html(html: &str, expected_id: &str) -> Option<GoodreadsRating> {
    if is_challenge(html) {
        return None;
    }
    let json: Value = serde_json::from_str(extract_next_data(html)?).ok()?;
    let state = json.pointer("/props/pageProps/apolloState")?.as_object()?;
    let book = find_book(state, expected_id)?;
    let work_ref = book.pointer("/work/__ref")?.as_str()?;
    let work = state.get(work_ref)?;
    let stats = deref_ref(state, work.get("stats")?)?;
    let rating = json_f64(stats.get("averageRating")?)?;
    if !(rating > 0.0 && rating <= 5.0) {
        return None;
    }
    // Apollo keys are sometimes Amazon resource names. The numeric id is the
    // one Goodreads still uses in /book/show links.
    let book_id = if expected_id
        .chars()
        .all(|character| character.is_ascii_digit())
    {
        expected_id.to_string()
    } else {
        find_book_id(state, expected_id)
            .filter(|id| id.chars().all(|character| character.is_ascii_digit()))?
    };
    Some(GoodreadsRating {
        url: show_url(&book_id),
        book_id,
        rating: round_rating(rating),
        rating_count: stats
            .get("ratingsCount")
            .and_then(json_i64)
            .unwrap_or(0)
            .max(0),
    })
}

fn find_book<'a>(state: &'a Map<String, Value>, expected_id: &str) -> Option<&'a Value> {
    if let Some(book) = state.get(&format!("Book:kca:{expected_id}")) {
        return Some(book);
    }
    state.iter().find_map(|(key, value)| {
        if !key.starts_with("Book:kca:") {
            return None;
        }
        let legacy = value.get("legacyId").and_then(json_i64);
        (legacy.is_some_and(|id| id.to_string() == expected_id)).then_some(value)
    })
}

fn find_book_id(state: &Map<String, Value>, expected_id: &str) -> Option<String> {
    state.iter().find_map(|(key, value)| {
        let id = key.strip_prefix("Book:kca:")?;
        let legacy = value.get("legacyId").and_then(json_i64);
        (legacy.is_some_and(|legacy| legacy.to_string() == expected_id) || id == expected_id)
            .then(|| id.to_string())
    })
}

fn deref_ref<'a>(state: &'a Map<String, Value>, value: &'a Value) -> Option<&'a Value> {
    if let Some(refer) = value.get("__ref").and_then(Value::as_str) {
        return state.get(refer);
    }
    Some(value)
}

fn extract_next_data(html: &str) -> Option<&str> {
    let marker = "<script id=\"__NEXT_DATA__\"";
    let start = html.find(marker)?;
    let json_start = html[start..].find('>')? + start + 1;
    let json_end = html[json_start..].find("</script>")? + json_start;
    Some(html[json_start..json_end].trim())
}

fn is_challenge(body: &str) -> bool {
    body.contains("awsWafCookieDomainList")
        || body.contains("AwsWafIntegration")
        || body.contains("id=\"challenge-container\"")
        || body.contains("id='challenge-container'")
}

fn parse_goodreads_id(value: &str) -> Option<String> {
    let trimmed = value.trim();
    if !trimmed.is_empty() && trimmed.chars().all(|c| c.is_ascii_digit()) {
        return Some(trimmed.to_string());
    }
    id_from_show_url(trimmed)
}

fn id_from_show_url(value: &str) -> Option<String> {
    let rest = value.split("/book/show/").nth(1)?;
    let id: String = rest.chars().take_while(|c| c.is_ascii_digit()).collect();
    (!id.is_empty()).then_some(id)
}

fn normalize_isbn(value: &str) -> Option<String> {
    let mut out = String::new();
    for character in value.chars() {
        if character.is_ascii_digit() {
            out.push(character);
        } else if character.eq_ignore_ascii_case(&'x') && out.len() == 9 {
            out.push('X');
        }
    }
    matches!(out.len(), 10 | 13).then_some(out)
}

fn prefer_isbn(current: Option<String>, next: Option<String>) -> Option<String> {
    match (current, next) {
        (Some(current), Some(next)) if current.len() >= next.len() => Some(current),
        (_, Some(next)) => Some(next),
        (current, None) => current,
    }
}

fn normalize_asin(value: &str) -> Option<String> {
    let value = value.trim();
    if value.len() == 10
        && value.chars().all(|c| c.is_ascii_alphanumeric())
        && !value.chars().all(|c| c.is_ascii_digit())
    {
        Some(value.to_string())
    } else {
        None
    }
}

fn is_derivative(title: &str) -> bool {
    let title = title.to_lowercase();
    [
        "summary of ",
        "study guide",
        "sparknotes",
        "cliffnotes",
        "cliffsnotes",
    ]
    .iter()
    .any(|marker| title.contains(marker))
}

fn normalize(value: &str) -> String {
    value
        .chars()
        .filter(|character| character.is_alphanumeric())
        .flat_map(|character| character.to_lowercase())
        .collect()
}

fn round_rating(rating: f64) -> f64 {
    (rating * 100.0).round() / 100.0
}

fn json_f64(value: &Value) -> Option<f64> {
    match value {
        Value::Number(number) => number.as_f64(),
        Value::String(text) => text.trim().replace(',', "").parse().ok(),
        _ => None,
    }
}

fn json_i64(value: &Value) -> Option<i64> {
    match value {
        Value::Number(number) => number
            .as_i64()
            .or_else(|| number.as_u64().and_then(|value| i64::try_from(value).ok()))
            .or_else(|| number.as_f64().map(|value| value.round() as i64)),
        Value::String(text) => text.trim().replace([',', ' '], "").parse().ok(),
        _ => None,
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

#[derive(sqlx::FromRow)]
struct CacheRow {
    book_id: Option<String>,
    rating: Option<f64>,
    rating_count: Option<i64>,
    url: Option<String>,
    fetched_at: String,
}

async fn read_fresh_cache(
    pool: &SqlitePool,
    item_id: &str,
    now: DateTime<Utc>,
) -> Result<Option<FreshCache>> {
    let row = sqlx::query_as::<_, CacheRow>(
        "SELECT book_id, rating, rating_count, url, fetched_at FROM goodreads_ratings WHERE item_id = ?",
    )
    .bind(item_id)
    .fetch_optional(pool)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    let Ok(fetched) = DateTime::parse_from_rfc3339(&row.fetched_at) else {
        return Ok(None);
    };
    let age = now.signed_duration_since(fetched.with_timezone(&Utc));
    let fresh = if row.rating.is_some() {
        age < HIT_TTL
    } else {
        age < MISS_TTL
    };
    if !fresh {
        return Ok(None);
    }
    Ok(Some(match (row.book_id, row.rating, row.url) {
        (Some(book_id), Some(rating), Some(url)) => FreshCache::Rating(GoodreadsRating {
            book_id,
            rating,
            rating_count: row.rating_count.unwrap_or(0),
            url,
        }),
        _ => FreshCache::Empty,
    }))
}

async fn write_cache(
    pool: &SqlitePool,
    item_id: &str,
    rating: Option<&GoodreadsRating>,
    now: DateTime<Utc>,
) -> Result<()> {
    sqlx::query(
        "INSERT INTO goodreads_ratings (item_id, book_id, rating, rating_count, url, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id) DO UPDATE SET
            book_id = excluded.book_id,
            rating = excluded.rating,
            rating_count = excluded.rating_count,
            url = excluded.url,
            fetched_at = excluded.fetched_at",
    )
    .bind(item_id)
    .bind(rating.map(|rating| rating.book_id.as_str()))
    .bind(rating.map(|rating| rating.rating))
    .bind(rating.map(|rating| rating.rating_count))
    .bind(rating.map(|rating| rating.url.as_str()))
    .bind(now.to_rfc3339())
    .execute(pool)
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book(title: &str, authors: &[&str], identifiers: &[(&str, &str)]) -> BookRef {
        BookRef::from_parts(title, authors, identifiers)
    }

    #[test]
    fn reads_identifiers_and_ignores_a_uuid_asin() {
        let identified = book(
            "Sex at Dawn",
            &["Christopher Ryan"],
            &[
                ("GOODREADS", "9522254"),
                ("isbn", "978-0-06-170781-0"),
                ("MOBI-ASIN", "B004OL2R34"),
            ],
        );
        assert_eq!(identified.goodreads_id.as_deref(), Some("9522254"));
        assert_eq!(identified.isbn.as_deref(), Some("9780061707810"));
        assert_eq!(identified.asin.as_deref(), Some("B004OL2R34"));

        let uuid = book(
            "The Happiness Hypothesis",
            &[],
            &[("MOBI-ASIN", "c87206be-ec9e-49ea-968a-60c077a079a1")],
        );
        assert!(uuid.asin.is_none());
        assert!(uuid.isbn.is_none());
    }

    #[test]
    fn prefers_the_author_match_and_skips_study_guides() {
        let items = parse_autocomplete(
            r#"[
                {"bookId":"1","bookTitleBare":"Summary of Sex at Dawn","author":"Study Guide","avgRating":4.9,"ratingsCount":20},
                {"bookId":"2","bookTitleBare":"Sex at Dawn","author":{"name":"Someone Else"},"avgRating":"3.50","ratingsCount":"9,000"},
                {"bookId":"3","title":"Sex at Dawn: How We Mate","author":"Christopher Ryan","avgRating":4.1,"ratingsCount":1200,"bookUrl":"/book/show/3"}
            ]"#,
        );
        let chosen = choose_autocomplete(
            &items,
            &book("Sex at Dawn", &["Christopher Ryan"], &[]),
            false,
        )
        .expect("author match");
        assert_eq!(chosen.book_id, "3");
        assert_eq!(chosen.rating, 4.1);
        assert_eq!(chosen.rating_count, 1200);
        assert_eq!(chosen.url, "https://www.goodreads.com/book/show/3");
    }

    #[test]
    fn an_ellipsis_and_a_subtitle_still_match_frankl() {
        let items = parse_autocomplete(
            r#"[{"bookId":"618108","bookTitleBare":"...trotzdem Ja zum Leben sagen: Ein Psychologe erlebt das Konzentrationslager","author":"Viktor E. Frankl","avgRating":4.36,"ratingsCount":960163}]"#,
        );
        let chosen = choose_autocomplete(
            &items,
            &book(
                "... trotzdem Ja zum Leben sagen",
                &["Viktor E. Frankl"],
                &[],
            ),
            false,
        )
        .expect("Frankl");
        assert_eq!(chosen.book_id, "618108");
        assert_eq!(chosen.rating, 4.36);
    }

    #[test]
    fn a_short_title_can_sit_inside_the_goodreads_title() {
        let items = parse_autocomplete(
            r#"[
                {"bookId":"1","bookTitleBare":"The Lord of Psalm 23","author":"David Gibson","avgRating":4.72,"ratingsCount":3533},
                {"bookId":"122981","bookTitleBare":"A Shepherd Looks at Psalm 23","author":"W. Phillip Keller","avgRating":4.53,"ratingsCount":18432}
            ]"#,
        );
        let chosen = choose_autocomplete(
            &items,
            &book("Psalm 23", &["Keller, W. Phillip"], &[]),
            false,
        )
        .expect("Keller");
        assert_eq!(chosen.book_id, "122981");
        assert_eq!(chosen.rating, 4.53);
    }

    #[test]
    fn a_shared_word_is_not_oshos_book() {
        let items = parse_autocomplete(
            r#"[{"bookId":"46015263","bookTitleBare":"All the Forgivenesses","author":"Elizabeth Hardinger","avgRating":4.23,"ratingsCount":22738}]"#,
        );
        assert!(choose_autocomplete(&items, &book("Forgiveness", &["Osho"], &[]), false).is_none());
    }

    #[test]
    fn title_and_author_selects_oshos_forgiveness() {
        let items = parse_autocomplete(
            r#"[
                {"bookId":"214400376","bookTitleBare":"El perdón: Su fuerza reside en el enfado / Forgiveness","author":"Osho","avgRating":5.0,"ratingsCount":1},
                {"bookId":"56269054","bookTitleBare":"Forgiveness","author":"Osho","avgRating":3.98,"ratingsCount":83}
            ]"#,
        );
        let chosen =
            choose_autocomplete(&items, &book("Forgiveness", &["Osho"], &[]), false).expect("Osho");
        assert_eq!(chosen.book_id, "56269054");
        assert_eq!(chosen.rating, 3.98);
        assert_eq!(chosen.rating_count, 83);
    }

    #[test]
    fn a_related_title_links_to_the_matching_book_without_a_rating() {
        let items = parse_autocomplete(
            r#"[
                {"bookId":"1","bookTitleBare":"Summary of Sex at Dawn","author":"Study Guide","avgRating":4.9,"ratingsCount":20},
                {"bookId":"2","bookTitleBare":"Sex at Dawn","author":{"name":"Someone Else"},"avgRating":"3.50","ratingsCount":"9,000"},
                {"bookId":"3","title":"Sex at Dawn: How We Mate","author":"Christopher Ryan","bookUrl":"/book/show/3"}
            ]"#,
        );
        let url = choose_show_url(&items, &book("Sex at Dawn", &["Christopher Ryan"], &[]))
            .expect("author match");
        assert_eq!(url, "https://www.goodreads.com/book/show/3");
    }

    #[test]
    fn a_missing_related_match_searches_goodreads() {
        assert_eq!(
            search_url("Coming Home to Yourself", &["Osho".into()]),
            "https://www.goodreads.com/search?q=Coming+Home+to+Yourself+Osho"
        );
        assert!(is_linked_url("https://www.goodreads.com/book/show/3"));
        assert!(is_linked_url(
            "https://www.goodreads.com/search?q=Coming+Home+to+Yourself+Osho"
        ));
        assert!(!is_linked_url("https://www.audible.com/pd/NEW1"));
    }

    #[test]
    fn isbn_search_takes_the_first_rated_book() {
        let items = parse_autocomplete(
            r#"[{"bookId":34485,"avgRating":4.25,"ratingsCount":"4,321","bookTitleBare":"When People Are Big and God Is Small"}]"#,
        );
        let chosen = choose_autocomplete(&items, &book("Ignored", &[], &[("isbn", "123")]), true)
            .expect("isbn hit");
        assert_eq!(chosen.book_id, "34485");
        assert_eq!(chosen.rating, 4.25);
        assert_eq!(chosen.rating_count, 4321);
    }

    #[test]
    fn reads_the_work_rating_from_the_book_page() {
        let html = r#"<html><script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"apolloState":{"Book:kca:34485":{"title":"When People Are Big","legacyId":34485,"work":{"__ref":"Work:kca:99"}},"Work:kca:99":{"stats":{"__ref":"BookWorkStats:kca:99"}},"BookWorkStats:kca:99":{"averageRating":4.25,"ratingsCount":4321}}}}}</script></html>"#;
        let rating = rating_from_html(html, "34485").expect("rating");
        assert_eq!(rating.rating, 4.25);
        assert_eq!(rating.rating_count, 4321);
        assert_eq!(rating.url, "https://www.goodreads.com/book/show/34485");
    }

    #[test]
    fn a_bot_check_is_not_a_rating() {
        let html = r#"<html><div id="challenge-container"></div><script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"apolloState":{}}}}</script></html>"#;
        assert!(rating_from_html(html, "1").is_none());
        assert!(is_challenge("awsWafCookieDomainList"));
    }

    #[tokio::test]
    async fn cache_remembers_a_hit_longer_than_a_miss() {
        let dir = tempfile::tempdir().unwrap();
        let pool = crate::store::sqlite::open_koshelf_pool(&dir.path().join("koshelf.sqlite"))
            .await
            .unwrap();
        crate::store::sqlite::run_koshelf_migrations(&pool)
            .await
            .unwrap();
        let now = Utc::now();
        assert!(
            read_fresh_cache(&pool, "book", now)
                .await
                .unwrap()
                .is_none()
        );

        let rating = GoodreadsRating {
            book_id: "1".into(),
            rating: 4.2,
            rating_count: 10,
            url: "https://www.goodreads.com/book/show/1".into(),
        };
        write_cache(&pool, "book", Some(&rating), now)
            .await
            .unwrap();
        write_cache(&pool, "missing", None, now).await.unwrap();

        match read_fresh_cache(&pool, "book", now).await.unwrap() {
            Some(FreshCache::Rating(found)) => assert_eq!(found, rating),
            other => panic!("expected a cached rating, got {other:?}"),
        }
        assert!(matches!(
            read_fresh_cache(&pool, "missing", now).await.unwrap(),
            Some(FreshCache::Empty)
        ));

        let after_miss = now + Duration::hours(13);
        assert!(
            read_fresh_cache(&pool, "missing", after_miss)
                .await
                .unwrap()
                .is_none()
        );
        assert!(
            read_fresh_cache(&pool, "book", after_miss)
                .await
                .unwrap()
                .is_some()
        );
        assert!(
            read_fresh_cache(&pool, "book", now + Duration::days(8))
                .await
                .unwrap()
                .is_none()
        );
    }
}
