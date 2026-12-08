
from pathlib import Path
from PIL import Image, UnidentifiedImageError


def preprocess_image(image, transform):
    """
    Load an image, convert it to RGB,
    and apply the ResNet50 preprocessing transform.
    """

    if transform is None:
        raise ValueError("A preprocessing transform is required.")

    try:
        # Handle image file paths
        if isinstance(image, (str, Path)):
            with Image.open(image) as img:
                rgb_image = img.convert("RGB")
                processed_image = transform(rgb_image)

        # Handle already loaded PIL images
        elif isinstance(image, Image.Image):
            rgb_image = image.convert("RGB")
            processed_image = transform(rgb_image)

        else:
            raise TypeError(
                "Image must be a file path or PIL Image."
            )

        return processed_image

    except FileNotFoundError:
        raise FileNotFoundError(
            f"Image file not found: {image}"
        )

    except (UnidentifiedImageError, OSError) as error:
        raise ValueError(
            f"Could not process image: {image}"
        ) from error
