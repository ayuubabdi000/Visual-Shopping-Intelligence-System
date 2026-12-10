"""Response models for the API."""

from pydantic import BaseModel


class SearchResult(BaseModel):
    rank: int
    product_id: int
    name: str
    similarity_score: float
    image_url: str
    category: str
    article_type: str
    colour: str
    gender: str


class SearchResponse(BaseModel):
    count: int
    results: list[SearchResult]


class ErrorResponse(BaseModel):
    detail: str
