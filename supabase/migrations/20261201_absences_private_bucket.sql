-- ==============================================================================
-- MIGRACIÓN: Bucket privado 'absences' y políticas RLS para certificados RRHH
-- Solo el dueño del archivo y los administradores autenticados pueden acceder.
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'absences',
    'absences',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "absences_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "absences_select_own_or_admin" ON storage.objects;
DROP POLICY IF EXISTS "absences_update_own_or_admin" ON storage.objects;
DROP POLICY IF EXISTS "absences_delete_own_or_admin" ON storage.objects;

CREATE POLICY "absences_insert_own"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'absences'
        AND (storage.foldername(name))[1] = 'certificates'
        AND storage.filename(name) LIKE (auth.uid()::text || '_%')
        AND EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND is_active IS NOT FALSE
        )
    );

CREATE POLICY "absences_select_own_or_admin"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'absences'
        AND EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid()
              AND p.is_active IS NOT FALSE
              AND (
                  p.role = 'admin'
                  OR storage.filename(name) LIKE (auth.uid()::text || '_%')
              )
        )
    );

CREATE POLICY "absences_update_own_or_admin"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'absences'
        AND EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid()
              AND p.is_active IS NOT FALSE
              AND (
                  p.role = 'admin'
                  OR storage.filename(name) LIKE (auth.uid()::text || '_%')
              )
        )
    );

CREATE POLICY "absences_delete_own_or_admin"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'absences'
        AND EXISTS (
            SELECT 1 FROM public.profiles p
            WHERE p.id = auth.uid()
              AND p.is_active IS NOT FALSE
              AND (
                  p.role = 'admin'
                  OR storage.filename(name) LIKE (auth.uid()::text || '_%')
              )
        )
    );
