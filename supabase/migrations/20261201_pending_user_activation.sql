-- ==============================================================================
-- MIGRACIÓN: Alta pendiente de aprobación administrativa para auto-registro
-- Los nuevos usuarios que se registren desde Login quedan con is_active = false
-- hasta que un administrador complete su configuración y los active en EmployeesPage.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  existing_profile_id uuid;
BEGIN
  SELECT id INTO existing_profile_id FROM public.profiles WHERE email = new.email LIMIT 1;

  IF existing_profile_id IS NOT NULL THEN
    UPDATE public.profiles SET id = new.id WHERE email = new.email;
  ELSE
    INSERT INTO public.profiles (id, full_name, role, email, is_active)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
      'employee',
      new.email,
      false
    );
  END IF;

  RETURN new;
END;
$function$;
