import { createClient, SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

let supabase: SupabaseClient | null = null;
const BUCKET_NAME = process.env.SUPABASE_BUCKET || 'getfit-media';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    });
    console.log('☁️  Supabase Cloud Storage initialized for bucket:', BUCKET_NAME);
  } catch (err: any) {
    console.warn('⚠️ Failed to initialize Supabase Storage client:', err.message);
  }
}

/**
 * Uploads a local file or buffer to Supabase Storage (Cloud)
 * Falls back to local /uploads/ URL if cloud storage is not configured.
 */
export async function uploadImage(
  filePath: string,
  filename: string,
  mimeType: string = 'image/jpeg',
  folder: string = 'photos'
): Promise<string> {
  if (supabase) {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      const storagePath = `${folder}/${filename}`;

      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, fileBuffer, {
          contentType: mimeType,
          upsert: true
        });

      if (error) {
        console.warn('Supabase upload error, using local fallback:', error.message);
      } else if (data) {
        const { data: publicUrlData } = supabase.storage
          .from(BUCKET_NAME)
          .getPublicUrl(storagePath);

        if (publicUrlData?.publicUrl) {
          console.log('☁️ Uploaded to Supabase Storage:', publicUrlData.publicUrl);
          return publicUrlData.publicUrl;
        }
      }
    } catch (err: any) {
      console.warn('Supabase storage exception, falling back to local URL:', err.message);
    }
  }

  // Local fallback
  return `/uploads/${filename}`;
}

/**
 * Deletes an image from cloud storage if it was stored in Supabase
 */
export async function deleteImage(imageUrl: string): Promise<void> {
  if (!supabase || !imageUrl) return;

  try {
    if (imageUrl.includes(BUCKET_NAME)) {
      const parts = imageUrl.split(`${BUCKET_NAME}/`);
      if (parts[1]) {
        await supabase.storage.from(BUCKET_NAME).remove([parts[1]]);
        console.log('🗑️ Deleted from Supabase Storage:', parts[1]);
      }
    }
  } catch (err: any) {
    console.warn('Could not delete from Supabase storage:', err.message);
  }
}
