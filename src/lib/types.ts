/**
 * Domain model — mirrors the UML class diagram in the OOM report.
 *
 *  User (abstract) ── Visitor | Researcher | Admin
 *  Expedition 1 ── * Resource
 *  Resource (abstract) ── Report | Dataset | Publication | MediaAsset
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

export type ResourceType = "report" | "dataset" | "publication" | "media";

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
  cover?: string;
  views: number;
  downloads: number;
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
}

export type Resource = Report | Dataset | Publication | MediaAsset;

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
