

import { RoomType, LodgeStatus} from '../enums/lodge.enum';

export interface CreateLodgeDto {
  name: string;
  description: string;
  roomType: RoomType;
  roomCount: number;
  availableRooms: number; 
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  rentPerYear: number; 
  area: string;
  amenityIds: number[]; 
  images: string[]; 
  latitude: number; 
  longitude: number; 
}




export interface LodgeAmenityDto {
  id: number;
  name: string;
  icon: string;
}

export interface LodgeFacultyDto {
  id: number;
  name: string;
  distanceM: number;
}

export interface LodgeReviewDto {
  id: number;
  rating: number;
  body: string | null;
  authorName: string;
  createdAt: Date;
}

export interface GetLodgeDto {
  id: number;
  name: string;
  description: string;
  roomType: RoomType;
  availableRooms: number;
  roomCount: number;
  images: string[];
  rentPerYear: number;
  status: LodgeStatus;
  area: string;

  latitude: number | null;
  longitude: number | null;
  distanceToCampusM: number | null;
  walkingDurationToCampusS: number | null;

  contactName: string;
  contactPhone: string;
  contactEmail: string | null;

  ratingAvg: number;
  ratingCount: number;

  amenities: LodgeAmenityDto[];
  faculties: LodgeFacultyDto[];
  recentReviews: LodgeReviewDto[];

  createdAt: Date;
  updatedAt: Date;
}

export interface GetLodgeReviewsDto {
  lodgeId: number;
  reviews: LodgeReviewDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}


export interface UpdateLodgeDto {
  name?: string;
  description?: string;
  roomType?: RoomType;
  roomCount?: number;
  availableRooms?: number;
  contactName?: string;
  contactPhone?: string;
  rentPerYear?: number;
  area?: string;
  contactEmail?: string;
  amenityIds?: number[];
  images?: string[];
  latitude?: number;
  longitude?: number;
}
