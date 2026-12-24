"""The optional lab of a project page: an interactive demo.

The only lab today is ``image-compare``: each sample is a base image with
up to four layers (a model output, the ground truth, a residual...) that a
slider reveals over it.
"""

from pathlib import PurePosixPath
from typing import Annotated, Any

from pydantic import BaseModel, Field, field_validator, model_validator

from src.schemas.common import LocalizedLabel, LocalizedLine, MediaRef
from src.schemas.project_parts import MediaItem
from src.schemas.project_taxonomy import LabKind

LabId = Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9-]{0,31}$")]


def _require_unique_ids[ItemT: LabLayer | LabSample](
    items: list[ItemT],
) -> list[ItemT]:
    """Reject a list where two entries share the same ``id``.

    Parameters
    ----------
    items : list
        Layers or samples, each with an ``id``.

    Returns
    -------
    list
        The unchanged list.

    Raises
    ------
    ValueError
        When an ``id`` repeats.
    """
    ids = [item.id for item in items]
    if len(ids) != len(set(ids)):
        raise ValueError("Ids must be unique.")
    return items


class LabLayer(BaseModel):
    """One image the slider reveals over a sample's base image.

    Attributes
    ----------
    id : str
        Stable identifier within the sample (``"predicted"``).
    label : LocalizedLabel
        Name of the view (``"IR previsto"``).
    src : str
        Image URL or media-bucket key.
    alt : LocalizedLine
        Alternative text of the image.
    description : LocalizedLine
        How to read the view.
    """

    id: LabId
    label: LocalizedLabel
    src: MediaRef
    alt: LocalizedLine
    description: LocalizedLine


class LabSample(BaseModel):
    """A ready-made example: a base image and its layers.

    Attributes
    ----------
    id : str
        Stable identifier within the lab (``"gt01"``).
    label : LocalizedLabel
        Name of the example.
    base : MediaItem
        The image every layer is compared against.
    layers : list[LabLayer]
        One to four views, with distinct ids.
    """

    id: LabId
    label: LocalizedLabel
    base: MediaItem
    layers: list[LabLayer] = Field(min_length=1, max_length=4)

    _unique_layers = field_validator("layers")(_require_unique_ids)


class LabModel(BaseModel):
    """A model of the lab as a file visitors run in their browser.

    Attributes
    ----------
    name : str
        Name of the model (``"resunet_nll"``), unique within the lab.
    model_url : str
        ONNX file under ``/media/models/`` (see ``tools/lab-model``). Only
        the site itself: the page's CSP blocks downloads from elsewhere.
    download_mb : int
        Size announced before the download, runtime included.
    uncertainty : bool
        Whether the model also says how unsure it is of each pixel.
    description : LocalizedLine or None
        What sets the model apart from the others.
    """

    name: Annotated[str, Field(pattern=r"^[a-z0-9][a-z0-9._-]{0,63}$")]
    model_url: Annotated[
        str,
        Field(pattern=r"^/media/models/[a-z0-9][a-z0-9.-]*\.onnx$", max_length=200),
    ]
    download_mb: int = Field(gt=0, le=200)
    uncertainty: bool = False
    description: LocalizedLine | None = None


class LabInference(BaseModel):
    """The models visitors can run on their own photo.

    Attributes
    ----------
    models : list[LabModel]
        One to twenty models, with distinct names; the first is preselected.
    """

    models: list[LabModel] = Field(min_length=1, max_length=20)

    @model_validator(mode="before")
    @classmethod
    def _read_single_model(cls, data: Any) -> Any:
        """Read a lab stored when it had one model, with an uncertainty."""
        if not isinstance(data, dict) or "model_url" not in data:
            return data
        name = PurePosixPath(str(data["model_url"])).stem
        return {"models": [{"name": name, "uncertainty": True, **data}]}

    @field_validator("models")
    @classmethod
    def _require_unique_names(cls, models: list[LabModel]) -> list[LabModel]:
        """Reject a list where two models share the same name."""
        if len({model.name for model in models}) != len(models):
            raise ValueError("Model names must be unique.")
        return models


class ProjectLab(BaseModel):
    """Interactive demo of a project, shown only when present.

    Attributes
    ----------
    kind : LabKind
        Which demo the page embeds.
    model : str or None
        Name of the model the samples were computed with.
    inference : LabInference or None
        Lets visitors run the models on their own photo, when present.
    samples : list[LabSample]
        One to six examples, with distinct ids.
    """

    kind: LabKind = LabKind.IMAGE_COMPARE
    model: str | None = Field(default=None, min_length=1, max_length=64)
    inference: LabInference | None = None
    samples: list[LabSample] = Field(min_length=1, max_length=6)

    _unique_samples = field_validator("samples")(_require_unique_ids)
