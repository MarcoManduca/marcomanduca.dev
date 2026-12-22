"""Integration tests for API paths with a trailing slash."""

import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.integration


@pytest.mark.parametrize(
    "path", ["/api/v1/projects/", "/api/v1/learning/", "/api/v1/technologies/"]
)
async def test_trailing_slash_is_a_404_and_never_redirects(
    public_client: AsyncClient, path: str
) -> None:
    # Act
    response = await public_client.get(path)

    # Assert: a redirect would point at the API Gateway host.
    assert response.status_code == 404
    assert "location" not in response.headers
