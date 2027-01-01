export interface LandingPageRoomType {
  id: number;
  name: string;
  price: number;
  description: string;
  capacity: number;
  amenities: string[];
  image: string;
}

export interface LandingPageAmenity {
  icon: string;
  name: string;
  description: string;
}

export interface LandingPageTestimonial {
  name: string;
  role: string;
  content: string;
  rating: number;
  image: string;
}
