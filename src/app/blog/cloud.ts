import { loadContent, saveContent, uploadImage } from '@/lib/api';

export async function blogCloudLoad(): Promise<unknown | null> {
  return loadContent('blog');
}

export async function blogCloudSave(blogData: unknown): Promise<string | null> {
  return saveContent('blog', blogData);
}

export async function uploadBlogImageToCloud(file: Blob | string): Promise<string> {
  return uploadImage(file, 'blog');
}
