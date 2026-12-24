-- Allow 'himpaudi' and 'igaba' preset_id values in shipment_records and save_shared_shipment RPC

ALTER TABLE public.shipment_records
  DROP CONSTRAINT IF EXISTS shipment_records_preset_id_check;

ALTER TABLE public.shipment_records
  ADD CONSTRAINT shipment_records_preset_id_check
  CHECK (preset_id = ANY (ARRAY['sm'::text, 'sju'::text, 'himpaudi'::text, 'igaba'::text]));

CREATE OR REPLACE FUNCTION public.save_shared_shipment(
  p_dedup_key text,
  p_action text,
  p_doc_type text,
  p_preset_id text,
  p_title text,
  p_recipient_summary text,
  p_item_count integer,
  p_total_koli integer,
  p_sender_snapshot jsonb,
  p_payload jsonb,
  p_recipients jsonb DEFAULT '[]'::jsonb,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_action text := CASE
    WHEN p_action IN ('save', 'print', 'pdf', 'excel') THEN p_action
    ELSE 'save'
  END;
  v_doc_type text := CASE
    WHEN p_doc_type IN ('resi', 'surat_jalan') THEN p_doc_type
    ELSE 'resi'
  END;
  v_preset text := CASE
    WHEN p_preset_id IN ('sm', 'sju', 'himpaudi', 'igaba') THEN p_preset_id
    ELSE 'sm'
  END;
  v_dedup text := pg_catalog.btrim(coalesce(p_dedup_key, ''));
  v_title text := pg_catalog.btrim(coalesce(p_title, ''));
  v_record public.shipment_records;
  v_inserted boolean := false;
  v_rec jsonb;
  v_item jsonb;
BEGIN
  IF pg_catalog.char_length(v_dedup) = 0 THEN
    RAISE EXCEPTION 'Deduplication key cannot be empty';
  END IF;
  IF pg_catalog.char_length(v_title) = 0 THEN
    v_title := CASE WHEN v_doc_type = 'surat_jalan' THEN 'Surat Jalan' ELSE 'Resi Pengiriman' END;
  END IF;

  INSERT INTO public.shipment_records (
    user_id,
    dedup_key,
    last_action,
    doc_type,
    preset_id,
    title,
    recipient_summary,
    item_count,
    total_koli,
    sender_snapshot,
    payload
  )
  VALUES (
    NULL,
    v_dedup,
    v_action,
    v_doc_type,
    v_preset,
    v_title,
    coalesce(p_recipient_summary, ''),
    GREATEST(coalesce(p_item_count, 1), 1),
    GREATEST(coalesce(p_total_koli, 0), 0),
    coalesce(p_sender_snapshot, '{}'::jsonb),
    coalesce(p_payload, '[]'::jsonb)
  )
  ON CONFLICT (dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING
  RETURNING * INTO v_record;

  IF v_record.id IS NOT NULL THEN
    v_inserted := true;

    FOR v_rec IN
      SELECT value FROM pg_catalog.jsonb_array_elements(coalesce(p_recipients, '[]'::jsonb))
    LOOP
      IF pg_catalog.char_length(pg_catalog.btrim(coalesce(v_rec->>'recipient_name', ''))) > 0 THEN
        PERFORM public.record_recipient_usage(
          v_rec->>'recipient_name',
          coalesce(v_rec->>'address', ''),
          coalesce(v_rec->>'phone', ''),
          coalesce(v_rec->>'last_item_name', ''),
          coalesce(v_rec->>'last_color_id', 'kelompok_a')
        );
      END IF;
    END LOOP;

    FOR v_item IN
      SELECT value FROM pg_catalog.jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
    LOOP
      IF pg_catalog.char_length(pg_catalog.btrim(coalesce(v_item->>'item_name', ''))) > 0 THEN
        PERFORM public.record_item_usage(
          v_item->>'item_name',
          coalesce(v_item->>'default_color_id', 'kelompok_a')
        );
      END IF;
    END LOOP;
  ELSE
    UPDATE public.shipment_records
    SET last_action = v_action
    WHERE dedup_key = v_dedup
    RETURNING * INTO v_record;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'inserted', v_inserted,
    'record', pg_catalog.to_jsonb(v_record)
  );
END;
$function$;
