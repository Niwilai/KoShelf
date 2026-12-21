//! Genre co-occurrence for the statistics chord chart.
//!
//! Each book contributes its subject tags. A link counts the books that carry
//! both genres. The chart keeps the most common genres and the strongest links.

use std::collections::{BTreeMap, BTreeSet, HashMap};

use serde::Serialize;

const GENRE_LIMIT: usize = 10;
const LINK_LIMIT: usize = 22;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct GenreCount {
    pub name: String,
    pub books: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct GenreLink {
    pub source: String,
    pub target: String,
    pub books: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct GenreLinksData {
    pub genres: Vec<GenreCount>,
    pub links: Vec<GenreLink>,
    pub book_count: usize,
    pub books_with_genres: usize,
    pub books_without_genres: usize,
    pub genre_total: usize,
}

pub fn build_genre_links(books: &[Vec<String>]) -> GenreLinksData {
    let mut counts: BTreeMap<String, usize> = BTreeMap::new();
    let mut pair_counts: BTreeMap<(String, String), usize> = BTreeMap::new();
    let mut books_with_genres = 0;

    for subjects in books {
        let unique = unique_subjects(subjects);
        if unique.is_empty() {
            continue;
        }
        books_with_genres += 1;
        for name in &unique {
            *counts.entry(name.clone()).or_default() += 1;
        }
        for i in 0..unique.len() {
            for j in (i + 1)..unique.len() {
                let left = unique[i].clone();
                let right = unique[j].clone();
                let key = if left <= right {
                    (left, right)
                } else {
                    (right, left)
                };
                *pair_counts.entry(key).or_default() += 1;
            }
        }
    }

    let mut genres: Vec<GenreCount> = counts
        .into_iter()
        .map(|(name, books)| GenreCount { name, books })
        .collect();
    genres.sort_by(|left, right| {
        right
            .books
            .cmp(&left.books)
            .then_with(|| left.name.cmp(&right.name))
    });
    let genre_total = genres.len();
    genres.truncate(GENRE_LIMIT);

    let allowed: BTreeSet<&str> = genres.iter().map(|genre| genre.name.as_str()).collect();
    let order: HashMap<&str, usize> = genres
        .iter()
        .enumerate()
        .map(|(index, genre)| (genre.name.as_str(), index))
        .collect();

    let mut links: Vec<GenreLink> = pair_counts
        .into_iter()
        .filter(|((left, right), _)| {
            allowed.contains(left.as_str()) && allowed.contains(right.as_str())
        })
        .map(|((left, right), books)| {
            if order[left.as_str()] <= order[right.as_str()] {
                GenreLink {
                    source: left,
                    target: right,
                    books,
                }
            } else {
                GenreLink {
                    source: right,
                    target: left,
                    books,
                }
            }
        })
        .collect();
    links.sort_by(|left, right| {
        right
            .books
            .cmp(&left.books)
            .then_with(|| left.source.cmp(&right.source))
            .then_with(|| left.target.cmp(&right.target))
    });
    links.truncate(LINK_LIMIT);

    GenreLinksData {
        genres,
        links,
        book_count: books.len(),
        books_with_genres,
        books_without_genres: books.len().saturating_sub(books_with_genres),
        genre_total,
    }
}

fn unique_subjects(subjects: &[String]) -> Vec<String> {
    let mut unique = BTreeSet::new();
    for subject in subjects {
        let name = subject.trim();
        if !name.is_empty() {
            unique.insert(name.to_string());
        }
    }
    unique.into_iter().collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_shared_genres_and_keeps_the_strongest_links() {
        let data = build_genre_links(&[
            vec!["Fiction".into(), "Classics".into()],
            vec!["Fiction".into(), "Classics".into(), "Fiction".into()],
            vec!["Fiction".into()],
            vec!["  ".into()],
            vec![],
        ]);

        assert_eq!(data.book_count, 5);
        assert_eq!(data.books_with_genres, 3);
        assert_eq!(data.books_without_genres, 2);
        assert_eq!(data.genre_total, 2);
        assert_eq!(
            data.genres,
            vec![
                GenreCount {
                    name: "Fiction".into(),
                    books: 3,
                },
                GenreCount {
                    name: "Classics".into(),
                    books: 2,
                },
            ]
        );
        assert_eq!(
            data.links,
            vec![GenreLink {
                source: "Fiction".into(),
                target: "Classics".into(),
                books: 2,
            }]
        );
    }

    #[test]
    fn drops_links_outside_the_top_genres() {
        let mut books = Vec::new();
        for index in 0..10 {
            books.push(vec![format!("Genre {index:02}")]);
            books.push(vec![format!("Genre {index:02}")]);
        }
        books.push(vec!["Genre 00".into(), "Genre 10".into()]);

        let data = build_genre_links(&books);
        assert_eq!(data.genres.len(), 10);
        assert_eq!(data.genre_total, 11);
        assert!(data.genres.iter().all(|genre| genre.name != "Genre 10"));
        assert!(data.links.is_empty());
    }
}
