import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision.models import resnet50, ResNet50_Weights

from src.preprocessing import preprocess_image


FEATURE_DIM = 2048


class FeatureExtractor:

    def __init__(self):
        """
        Load the pretrained ResNet50 model once.
        The model is only used for feature extraction (no training).
        """

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        print("Using device:", self.device)

        # Load pretrained ResNet50
        self.weights = ResNet50_Weights.IMAGENET1K_V2
        self.model = resnet50(weights=self.weights)

        # Remove classification layer -> model outputs 2048 features
        self.model.fc = nn.Identity()

        # Evaluation mode and no training
        self.model.eval()
        for parameter in self.model.parameters():
            parameter.requires_grad = False

        # Move model to device
        self.model = self.model.to(self.device)

        # Preprocessing that belongs to these weights.
        # The same transform is used for catalog and query images.
        self.preprocess = self.weights.transforms()

        print("ResNet50 Feature Extractor loaded successfully!")

    def extract_features(self, images):
        """
        Extract L2-normalized features from a batch of preprocessed images.

        images: tensor with shape (batch_size, 3, H, W),
                or (3, H, W) for a single image.
        returns: tensor with shape (batch_size, 2048)
        """

        # Check the input
        if not isinstance(images, torch.Tensor):
            raise TypeError("Input must be a torch.Tensor.")

        if images.ndim == 3:
            images = images.unsqueeze(0)

        if images.ndim != 4 or images.shape[1] != 3:
            raise ValueError(
                "Input must have shape (batch_size, 3, height, width), "
                f"got {tuple(images.shape)}."
            )

        if images.shape[0] == 0:
            raise ValueError("Input batch is empty.")

        if not torch.isfinite(images).all():
            raise ValueError("Input contains NaN or infinite values.")

        images = images.to(self.device, dtype=torch.float32)

        # Run the model
        try:
            with torch.inference_mode():
                features = self.model(images)

                # L2 normalization
                features = F.normalize(features, p=2, dim=1)

        except RuntimeError as error:
            raise RuntimeError(f"Feature extraction failed: {error}") from error

        # Check the output
        if features.shape != (images.shape[0], FEATURE_DIM):
            raise RuntimeError(
                f"Expected features of shape ({images.shape[0]}, {FEATURE_DIM}), "
                f"got {tuple(features.shape)}."
            )

        if not torch.isfinite(features).all():
            raise RuntimeError("Extracted features contain invalid values.")

        return features

    def extract_image_features(self, images, batch_size=32):
        """
        Extract features directly from images (file paths or PIL Images).

        images: one image, or a list of images
        returns: tensor with shape (number_of_images, 2048)
        """

        if not isinstance(images, (list, tuple)):
            images = [images]

        if len(images) == 0:
            raise ValueError("No images were given.")

        if not isinstance(batch_size, int) or batch_size <= 0:
            raise ValueError("batch_size must be a positive integer.")

        all_features = []

        # Process the images in small batches to save memory
        for start in range(0, len(images), batch_size):
            batch_images = images[start:start + batch_size]

            batch = torch.stack([
                preprocess_image(image, self.preprocess)
                for image in batch_images
            ])

            all_features.append(self.extract_features(batch).cpu())

        return torch.cat(all_features, dim=0)
