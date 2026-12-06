import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Faculty } from "../entities/faculty.entity";

const ORS_MATRIX_URL =
  "https://api.heigit.org/openrouteservice/v2/matrix/foot-walking";

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type FacultyDistance = {
  facultyId: number;
  name: string;
  distanceM: number;
  durationS: number;
};

export type LodgeDistances = {
  distanceToCampusM: number;
  walkingDurationToCampusS: number;
  nearestFaculty: FacultyDistance;
  faculties: FacultyDistance[];
};

type MatrixResponse = {
  distances: (number | null)[][];
  durations: (number | null)[][];
};

type FacultyDestination = Coordinates & {
  facultyId: number;
  name: string;
};

@Injectable()
export class LocationService {
  private readonly apiKey: string;
  private readonly campusCenter: Coordinates;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Faculty)
    private readonly facultyRepository: Repository<Faculty>,
  ) {
    // Fails fast on app boot if any of these are missing from .env
    this.apiKey = this.configService.getOrThrow<string>("ORS_API_KEY");
    this.campusCenter = this.readCampusCenter();
  }


  async calculateLodgeDistances(lodge: Coordinates): Promise<LodgeDistances> {
    this.assertValidCoordinates(lodge, "Lodge coordinates are invalid");

    const faculties = await this.loadFacultyDestinations();

    if (faculties.length === 0) {
      throw new Error("No faculty locations were found");
    }

    const destinations: Coordinates[] = [this.campusCenter, ...faculties];
    const matrix = await this.requestMatrix(lodge, destinations);

    const distances = matrix.distances?.[0];
    const durations = matrix.durations?.[0];

    if (
      !distances ||
      !durations ||
      distances.length !== destinations.length ||
      durations.length !== destinations.length
    ) {
      throw new Error("OpenRouteService returned an invalid matrix");
    }

    const campusDistanceM = distances[0];
    const campusDurationS = durations[0];

    if (campusDistanceM == null || campusDurationS == null) {
      throw new Error("No walking route found to the campus centre");
    }

    const facultyDistances = faculties
      .map((faculty, index): FacultyDistance | null => {
        const distanceM = distances[index + 1];
        const durationS = durations[index + 1];

        if (distanceM == null || durationS == null) {
          return null;
        }

        return {
          facultyId: faculty.facultyId,
          name: faculty.name,
          distanceM: Math.round(distanceM),
          durationS: Math.round(durationS),
        };
      })
      .filter((item): item is FacultyDistance => item !== null)
      .sort((a, b) => a.distanceM - b.distanceM);

    const [nearestFaculty] = facultyDistances;

    if (!nearestFaculty) {
      throw new Error("No walking routes found to any faculty");
    }

    return {
      distanceToCampusM: Math.round(campusDistanceM),
      walkingDurationToCampusS: Math.round(campusDurationS),
      nearestFaculty,
      faculties: facultyDistances,
    };
  }


  private async loadFacultyDestinations(): Promise<FacultyDestination[]> {
    const faculties = await this.facultyRepository.find();

    return faculties
      .map((faculty) => this.toDestination(faculty))
      .filter((item): item is FacultyDestination => item !== null);
  }

  private toDestination(faculty: Faculty): FacultyDestination | null {
    const latitude = Number(faculty.latitude);
    const longitude = Number(faculty.longitude);

    if (!this.isValidCoordinates({ latitude, longitude })) {
      return null;
    }

    return {
      facultyId: faculty.id,
      name: faculty.name,
      latitude,
      longitude,
    };
  }


    private async requestMatrix(
    lodge: Coordinates,
    destinations: Coordinates[],
  ): Promise<MatrixResponse> {
    const response = await fetch(ORS_MATRIX_URL, {
      method: "POST",
      headers: {
        Authorization: this.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        locations: [
          [lodge.longitude, lodge.latitude],
          ...destinations.map((point) => [point.longitude, point.latitude]),
        ],
        sources: ["0"],
        destinations: destinations.map((_, index) => String(index + 1)),
        metrics: ["distance", "duration"],
        units: "m",
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");

      throw new Error(
        `OpenRouteService request failed with status ${response.status} (${ORS_MATRIX_URL}): ${detail.slice(0, 500)}`,
      );
    }

    return (await response.json()) as MatrixResponse;
  }


  private readCampusCenter(): Coordinates {
    const latitude = Number(
      this.configService.getOrThrow<string>("CAMPUS_CENTER_LATITUDE"),
    );
    const longitude = Number(
      this.configService.getOrThrow<string>("CAMPUS_CENTER_LONGITUDE"),
    );

    const center = { latitude, longitude };
    this.assertValidCoordinates(
      center,
      "Campus centre coordinates are missing or invalid",
    );

    return center;
  }

  private isValidCoordinates({ latitude, longitude }: Coordinates): boolean {
    return (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }

  private assertValidCoordinates(point: Coordinates, message: string): void {
    if (!this.isValidCoordinates(point)) {
      throw new Error(message);
    }
  }
}