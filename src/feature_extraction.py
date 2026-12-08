
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision.models import resnet50, ResNet50_Weights


class FeatureExtractor:

    def __init__(self):

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        print("Using device:", self.device)

        # Load pretrained ResNet50
        self.weights = ResNet50_Weights.IMAGENET1K_V2
        self.model = resnet50(weights=self.weights)

        # Remove classification layer
        self.model.fc = nn.Identity()

        # Evaluation mode
        self.model.eval()

        # Move model to device
        self.model = self.model.to(self.device)

        # Correct preprocessing
        self.preprocess = self.weights.transforms()

        print("ResNet50 Feature Extractor loaded successfully!")

    def extract_features(self, images):

        images = images.to(self.device)

        with torch.inference_mode():
            features = self.model(images)

            # L2 normalization
            features = F.normalize(features, p=2, dim=1)

        return features
