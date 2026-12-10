from pathlib import Path

import torch
from PIL import Image, ImageOps, UnidentifiedImageError
from torchvision.models import ResNet50_Weights


# The same ImageNet transform that FeatureExtractor uses
# (resize, center crop to 224x224, convert to tensor, normalize).
DEFAULT_TRANSFORM = ResNet50_Weights.IMAGENET1K_V2.transforms()


def load_rgb_image(image):
    """
    Open an image (file path or PIL Image) and return it as an RGB PIL Image.

    - Phone photos are rotated using their EXIF orientation.
    - Transparent images (PNG, WEBP) get a white background,
    like the catalog product photos.
    """

    # 1. Open the image
    if isinstance(image, (str, Path)):
        image_path = Path(image)

        if not image_path.exists():
            raise FileNotFoundError(f"Image file not found: {image_path}")

        if not image_path.is_file():
            raise ValueError(f"Image path is not a file: {image_path}")

        try:
            with Image.open(image_path) as img:
                # load() reads all pixels now, so corrupt files fail here
                img.load()
                pil_image = img.copy()
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
            raise ValueError(
                f"Could not read image (unreadable or corrupted): {image_path}"
            ) from error

    elif isinstance(image, Image.Image):
        pil_image = image

    else:
        raise TypeError("Image must be a file path or PIL Image.")

    # 2. Fix rotation and convert to RGB
    try:
        pil_image = ImageOps.exif_transpose(pil_image)

        has_transparency = (
            pil_image.mode in ("RGBA", "LA")
            or (pil_image.mode == "P" and "transparency" in pil_image.info)
        )

        if has_transparency:
            rgba_image = pil_image.convert("RGBA")
            white_background = Image.new("RGB", rgba_image.size, (255, 255, 255))
            white_background.paste(rgba_image, mask=rgba_image.getchannel("A"))
            return white_background

        return pil_image.convert("RGB")

    except OSError as error:
        raise ValueError(
            "Could not process image (unreadable or corrupted)."
        ) from error


def preprocess_image(image, transform=None):
    """
    Prepare one image for ResNet50.

    Works the same way for every product category and for both
    catalog images and uploaded query images.

    Returns a float tensor with shape (3, 224, 224).
    Use .unsqueeze(0) to add the batch dimension before the model.
    """

    if transform is None:
        transform = DEFAULT_TRANSFORM

    rgb_image = load_rgb_image(image)
    processed_image = transform(rgb_image)

    # Check that the output is what ResNet50 expects
    if not isinstance(processed_image, torch.Tensor):
        raise ValueError("Transform must return a torch.Tensor.")

    if processed_image.ndim != 3 or processed_image.shape[0] != 3:
        raise ValueError(
            "Processed image must have shape (3, height, width), "
            f"got {tuple(processed_image.shape)}."
        )

    if not torch.isfinite(processed_image).all():
        raise ValueError("Processed image contains invalid values.")

    return processed_image.float()
