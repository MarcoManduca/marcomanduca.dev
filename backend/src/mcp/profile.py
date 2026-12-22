"""The CV as text, read from the site itself.

Experience, education and skills live in the frontend's locale files. The
build publishes them as Markdown (``/about-me.md``), so that page stays the
only source and the backend holds no copy to keep in sync.
"""

import time
from functools import lru_cache
from urllib.error import URLError
from urllib.request import urlopen

from src.config import get_settings
from src.mcp.errors import ToolError

_TIMEOUT_SECONDS = 5
_CACHE_SECONDS = 3600
_PATHS = {"en": "/about-me.md", "it": "/it/about-me.md"}


@lru_cache(maxsize=len(_PATHS))
def _download(url: str, period: int) -> str:
    """Fetch a page once per cache period (``period`` only keys the cache)."""
    # The URL is the configured site plus a fixed path, never user input.
    with urlopen(url, timeout=_TIMEOUT_SECONDS) as response:  # noqa: S310
        return response.read().decode("utf-8")


def read_profile(language: str) -> str:
    """Return the CV as Markdown.

    Parameters
    ----------
    language : str
        ``"en"`` or ``"it"``.

    Returns
    -------
    str
        The About page's text.

    Raises
    ------
    ToolError
        When the site cannot be read.
    """
    url = f"{get_settings().site_url}{_PATHS[language]}"
    try:
        return _download(url, int(time.time() // _CACHE_SECONDS))
    except (URLError, TimeoutError) as error:
        raise ToolError("The profile is not available right now.") from error


def clear_profile_cache() -> None:
    """Forget the downloaded pages (tests)."""
    _download.cache_clear()
