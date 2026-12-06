import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { v2 as cloudinary } from "cloudinary";

const UPLOAD_FOLDER = "lodgelens/lodges";

export interface UploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

@Injectable()
export class CloudinaryService {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.cloudName = this.configService.getOrThrow<string>(
      "CLOUDINARY_CLOUD_NAME",
    );
    this.apiKey = this.configService.getOrThrow<string>("CLOUDINARY_API_KEY");
    this.apiSecret = this.configService.getOrThrow<string>(
      "CLOUDINARY_API_SECRET",
    );
  }

  createUploadSignature(): UploadSignature {
    const timestamp = Math.round(Date.now() / 1000);

    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder: UPLOAD_FOLDER },
      this.apiSecret,
    );

    return {
      cloudName: this.cloudName,
      apiKey: this.apiKey,
      timestamp,
      folder: UPLOAD_FOLDER,
      signature,
    };
  }
}