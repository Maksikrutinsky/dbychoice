import { loadContent, saveContent, uploadImage } from '@/lib/api';
import type { Project } from './page';

export async function cloudLoad(): Promise<Project[] | null> {
  return loadContent<Project[]>('projects');
}

export async function cloudSave(projects: Project[]): Promise<string | null> {
  return saveContent('projects', projects);
}

/** Uploads a single image (data: URL from the admin compressor) to KV; returns its URL. */
export async function uploadImageToCloud(base64: string, projectId: string): Promise<string> {
  return uploadImage(base64, `portfolio-${projectId}`);
}

/** True when the image is already stored (not a local data: URL waiting for upload). */
export function isCloudUrl(src: string): boolean {
  return !src.startsWith('data:');
}
