export type AnimalType = 'dogs' | 'boar' | 'wolf_jackal' | 'reptiles' | 'other';
export type DangerLevel = 'low' | 'medium' | 'high';
export type ReportStatus = 'new' | 'under_review' | 'in_progress' | 'resolved' | 'rejected';

export interface PublicReport {
  id: string;
  tracking_code: string;
  animal_type: AnimalType;
  other_animal_type: string | null;
  estimated_count: number;
  danger_level: DangerLevel;
  attack_occurred: boolean;
  bite_occurred: boolean;
  injury_occurred: boolean;
  description: string | null;
  public_location: { lat: number; lng: number };
  place_hint: string | null;
  status: ReportStatus;
  submitted_at: string;
}

export interface TrackedReport {
  tracking_code: string;
  animal_type: AnimalType;
  other_animal_type: string | null;
  danger_level: DangerLevel;
  status: ReportStatus;
  place_hint: string | null;
  admin_note: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  leader_name: string | null;
  leader_phone: string | null;
  is_active: boolean;
}

export interface StoredDraft {
  savedAt: string;
  payload: Record<string, unknown>;
}
