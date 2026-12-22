/**
 * Domain model — mirrors the UML class diagram in the OOM report.
 *
 *  User (abstract) ── Visitor | Researcher | Admin
 *  Expedition 1 ── * Resource
 *  Resource (abstract) ── Report | Dataset | Publication | MediaAsset | Activity
 *  Resource * ── * Tag
 *  Resource 1 ── * OutreachPost ── SocialChannel
 *  Resource 1 ── * ApprovalRequest (review history)
 */

export type Role = "visitor" | "researcher" | "admin";

export type Region = "antarctic" | "arctic" | "himalaya" | "southern-ocean";

export interface Station {
  id: string;
  name: string;
  region: Region;
  established: number;
  location: string;
  /** position on the stylised polar map, 0..100 */
  map: { x: number; y: number };
  status: "active" | "decommissioned";
  summary: string;
}

export interface Expedition {
  id: string;
  code: string;
  name: string;
  region: Region;
  season: string;
  startDate: string;
  endDate: string;
  stationId: string;
  vessel?: string;
  members: number;
  leader: string;
  summary: string;
  highlights: string[];
  cover: string;
}

export type ResourceType = "report" | "dataset" | "publication" | "media" | "activity";

/** Lifecycle — mirrors the UML state diagram */
export type ResourceStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "revision"
  | "approved"
  | "published"
  | "archived";

export type Access = "open" | "restricted";

/** The five layers of the vertical section, top to bottom. */
export type Stratum = "air" | "surface" | "ice" | "sea" | "bed";

export interface ResourceBase {
  id: string;
  type: ResourceType;
  title: string;
  summary: string;
  expeditionId?: string;
  authors: string[];
  date: string; // ISO
  tags: string[];
  status: ResourceStatus;
  access: Access;
  /** Layer the material was collected in */
  stratum: Stratum;
  /** Metres above (+) or below (-) the local snow, sea or ground surface */
  heightM: number;
  cover?: string;
  views: number;
  downloads: number;
  /** Set by the server when a file is attached */
  hasFile?: boolean;
}

export interface Report extends ResourceBase {
  type: "report";
  pages: number;
  format: "PDF";
  sizeMb: number;
}

export interface Dataset extends ResourceBase {
  type: "dataset";
  variables: string[];
  coverage: string;
  temporal: string;
  format: "NetCDF" | "CSV" | "HDF5" | "GeoTIFF";
  sizeMb: number;
}

export interface Publication extends ResourceBase {
  type: "publication";
  journal: string;
  volume?: string;
}

export interface MediaAsset extends ResourceBase {
  type: "media";
  kind: "photo" | "video";
  durationSec?: number;
  credit: string;
  /** A film that ships with the site and can be played on the page */
  src?: string;
}

export type ActivityKind = "open-day" | "exhibition" | "lecture" | "school" | "workshop" | "ceremony";

/** Something the institute did or will do: an open day, a lecture, a school visit. */
export interface Activity extends ResourceBase {
  type: "activity";
  kind: ActivityKind;
  place: string;
  /** Last day, when it runs for more than one */
  endDate?: string;
  /** How many people came, once it is over */
  audience?: number;
}

export type Resource = Report | Dataset | Publication | MediaAsset | Activity;

export type Channel = "instagram" | "x" | "linkedin" | "youtube" | "website";

export type PostStatus = "draft" | "scheduled" | "posted" | "failed";

export interface OutreachPost {
  id: string;
  resourceId: string;
  channel: Channel;
  text: string;
  hashtags: string[];
  status: PostStatus;
  scheduledFor?: string;
  createdAt: string;
}

export interface ApprovalEvent {
  resourceId: string;
  from: ResourceStatus;
  to: ResourceStatus;
  by: string;
  note?: string;
  at: string;
}

export interface AccessRequest {
  id: string;
  resourceId: string;
  resourceTitle: string;
  name: string;
  email: string;
  affiliation: string;
  purpose: string;
  decision: "pending" | "approved" | "denied";
  createdAt: string;
}
