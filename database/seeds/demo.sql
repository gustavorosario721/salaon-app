-- SalaON — dados para ambiente de demonstração
-- Execute no SQL Editor do Supabase, depois de gerar o hash da senha:
--   node scripts/generate-demo-password-hash.js
-- Copie o hash gerado e substitua o valor de v_password_hash abaixo.
--
-- O hash precisa seguir o formato usado por src/auth.js:
-- pbkdf2$260000$<32 caracteres hexadecimais>$<64 caracteres hexadecimais>
--
-- Segurança:
-- - cria um salão isolado chamado "SalaON Estúdio de Beleza (Demonstração)";
-- - não apaga nem atualiza dados de outros salões;
-- - se o salão demonstrativo já existir, encerra sem duplicar registros;
-- - a conta exige troca de senha no primeiro acesso;
-- - todos os registros são fictícios e servem apenas para demonstração.

BEGIN;

DO $demo$
DECLARE
  v_password_hash TEXT := 'COLE_AQUI_O_HASH_PBKDF2_GERADO';
  v_salon_id INTEGER;
  v_owner_id INTEGER;
  v_professional_1 INTEGER;
  v_professional_2 INTEGER;
  v_client_1 INTEGER;
  v_client_2 INTEGER;
  v_client_3 INTEGER;
  v_appointment_id INTEGER;
  v_category_services INTEGER;
  v_category_rent INTEGER;
  v_category_supplies INTEGER;
  v_category_fixed INTEGER;
  v_method_pix INTEGER;
  v_method_credit INTEGER;
  v_method_debit INTEGER;
  v_method_cash INTEGER;
  v_method_manual INTEGER;
  v_today DATE := (NOW() AT TIME ZONE 'America/Bahia')::DATE;
  v_service RECORD;
  r RECORD;
BEGIN
  IF v_password_hash = 'COLE_AQUI_O_HASH_PBKDF2_GERADO'
     OR v_password_hash !~ '^pbkdf2\$260000\$[0-9a-f]{32}\$[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Antes de executar, gere um hash com node scripts/generate-demo-password-hash.js e substitua v_password_hash neste arquivo.';
  END IF;

  SELECT id INTO v_salon_id
  FROM public.salons
  WHERE name = 'SalaON Estúdio de Beleza (Demonstração)'
  ORDER BY id
  LIMIT 1;

  IF v_salon_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.users
      WHERE salon_id = v_salon_id AND LOWER(email) = 'dona@salaon.local'
    ) THEN
      RAISE EXCEPTION 'O salão de demonstração já existe, mas a conta proprietária não foi encontrada. Nenhum dado foi alterado.';
    END IF;
    RAISE NOTICE 'O ambiente demonstrativo já existe. Nenhum registro foi duplicado ou alterado.';
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM public.users WHERE LOWER(email) = 'dona@salaon.local') THEN
    RAISE EXCEPTION 'O e-mail dona@salaon.local já está em uso por outro salão. Nenhum dado foi inserido.';
  END IF;

  INSERT INTO public.salons (name, timezone, currency)
  VALUES ('SalaON Estúdio de Beleza (Demonstração)', 'America/Bahia', 'BRL')
  RETURNING id INTO v_salon_id;

  INSERT INTO public.users (
    salon_id, email, name, role, password_hash, must_change_password, account_type, active
  )
  VALUES (
    v_salon_id, 'dona@salaon.local', 'Gestora SalaON', 'owner',
    v_password_hash, 1, 'staff', 1
  )
  RETURNING id INTO v_owner_id;

  INSERT INTO public.categories (salon_id, name, type)
  VALUES
    (v_salon_id, 'Serviços', 'income'),
    (v_salon_id, 'Produtos', 'income'),
    (v_salon_id, 'Aluguel', 'expense'),
    (v_salon_id, 'Produtos e materiais', 'expense'),
    (v_salon_id, 'Contas fixas', 'expense'),
    (v_salon_id, 'Comissões', 'expense'),
    (v_salon_id, 'Outros', 'both');

  SELECT id INTO v_category_services FROM public.categories WHERE salon_id=v_salon_id AND name='Serviços' AND type='income';
  SELECT id INTO v_category_rent FROM public.categories WHERE salon_id=v_salon_id AND name='Aluguel' AND type='expense';
  SELECT id INTO v_category_supplies FROM public.categories WHERE salon_id=v_salon_id AND name='Produtos e materiais' AND type='expense';
  SELECT id INTO v_category_fixed FROM public.categories WHERE salon_id=v_salon_id AND name='Contas fixas' AND type='expense';

  INSERT INTO public.payment_methods (salon_id, name)
  VALUES
    (v_salon_id, 'Pix'),
    (v_salon_id, 'Cartão de crédito'),
    (v_salon_id, 'Cartão de débito'),
    (v_salon_id, 'Dinheiro'),
    (v_salon_id, 'Transferência bancária'),
    (v_salon_id, 'Manual');

  SELECT id INTO v_method_pix FROM public.payment_methods WHERE salon_id=v_salon_id AND name='Pix';
  SELECT id INTO v_method_credit FROM public.payment_methods WHERE salon_id=v_salon_id AND name='Cartão de crédito';
  SELECT id INTO v_method_debit FROM public.payment_methods WHERE salon_id=v_salon_id AND name='Cartão de débito';
  SELECT id INTO v_method_cash FROM public.payment_methods WHERE salon_id=v_salon_id AND name='Dinheiro';
  SELECT id INTO v_method_manual FROM public.payment_methods WHERE salon_id=v_salon_id AND name='Manual';
  UPDATE public.payment_methods SET active=0 WHERE id=v_method_manual AND salon_id=v_salon_id;

  INSERT INTO public.professionals (salon_id, name, email, phone, default_commission_bps)
  VALUES (v_salon_id, 'Camila Nascimento', 'camila@example.local', '', 4000)
  RETURNING id INTO v_professional_1;

  INSERT INTO public.professionals (salon_id, name, email, phone, default_commission_bps)
  VALUES (v_salon_id, 'Joana Santos', 'joana@example.local', '', 3500)
  RETURNING id INTO v_professional_2;

  INSERT INTO public.clients (salon_id, name, phone, email, notes, consent_contact, consent_at)
  VALUES (v_salon_id, 'Marina Oliveira', '(71) 90000-0101', '', '', 1, NOW()::TEXT)
  RETURNING id INTO v_client_1;

  INSERT INTO public.clients (salon_id, name, phone, email, notes, consent_contact, consent_at)
  VALUES (v_salon_id, 'Lívia Costa', '(71) 90000-0102', '', '', 0, NULL)
  RETURNING id INTO v_client_2;

  INSERT INTO public.clients (salon_id, name, phone, email, notes, consent_contact, consent_at)
  VALUES (v_salon_id, 'Rafaela Almeida', '(71) 90000-0103', '', '', 1, NOW()::TEXT)
  RETURNING id INTO v_client_3;

  INSERT INTO public.services (salon_id, name, category, duration_minutes, price_cents, commission_bps)
  VALUES
    (v_salon_id, 'Escova + Prancha', 'Cabelos', 60, 4000, 3000),
    (v_salon_id, 'Escova + Babyliss', 'Cabelos', 75, 7000, 3000),
    (v_salon_id, 'Hidratação + Escova', 'Cabelos', 90, 8000, 3000),
    (v_salon_id, 'Corte', 'Cabelos', 45, 4000, 3000),
    (v_salon_id, 'Coloração', 'Cabelos', 120, 10000, 3000),
    (v_salon_id, 'Mechas', 'Cabelos', 180, 35000, 3000),
    (v_salon_id, 'Progressiva', 'Cabelos', 180, 15000, 3000),
    (v_salon_id, 'Botox Capilar', 'Cabelos', 120, 12000, 3000),
    (v_salon_id, 'Fitagem', 'Cabelos', 60, 5000, 3000),
    (v_salon_id, 'Design Sobrancelhas', 'Sobrancelhas', 30, 3000, 5000),
    (v_salon_id, 'Design com Henna', 'Sobrancelhas', 45, 4000, 5000),
    (v_salon_id, 'Cílios Postiços', 'Cílios', 30, 3500, 5000),
    (v_salon_id, 'Cílios Tufinhos', 'Cílios', 45, 4700, 5000),
    (v_salon_id, 'Buço', 'Depilação', 15, 1200, 4000),
    (v_salon_id, 'Buço Completo', 'Depilação', 20, 2000, 4000),
    (v_salon_id, 'Axilas', 'Depilação', 30, 2500, 4000),
    (v_salon_id, 'Meia Perna', 'Depilação', 45, 5000, 4000),
    (v_salon_id, 'Decote', 'Depilação', 45, 5000, 4000),
    (v_salon_id, 'Manicure', 'Unhas', 45, 2500, 5000),
    (v_salon_id, 'Pedicure', 'Unhas', 45, 2500, 5000),
    (v_salon_id, 'SPA dos Pés', 'Unhas', 60, 3500, 5000),
    (v_salon_id, 'Reposição', 'Unhas', 60, 5000, 5000),
    (v_salon_id, 'Remoção de Calos', 'Unhas', 40, 4000, 5000),
    (v_salon_id, 'Molde F1', 'Unhas', 180, 10000, 5000),
    (v_salon_id, 'Manutenção', 'Unhas', 120, 8500, 5000),
    (v_salon_id, 'Banho de gel', 'Unhas', 90, 6500, 5000),
    (v_salon_id, 'Blindagem', 'Unhas', 75, 4000, 5000),
    (v_salon_id, 'Maquiagem', 'Make', 90, 12000, 4000),
    (v_salon_id, 'Penteado', 'Make', 90, 10000, 4000);

  INSERT INTO public.professional_services (salon_id, professional_id, service_id)
  SELECT v_salon_id, p.id, s.id
  FROM public.professionals p
  CROSS JOIN public.services s
  WHERE p.salon_id=v_salon_id AND s.salon_id=v_salon_id;

  -- Cinco atendimentos concluídos, com recebimento e comissão correspondentes.
  FOR r IN
    SELECT * FROM (VALUES
      (v_client_1, v_professional_1, 'Escova + Prancha', -2, 'Marina', v_method_pix),
      (v_client_2, v_professional_2, 'Manicure', -5, 'Lívia', v_method_credit),
      (v_client_3, v_professional_1, 'Hidratação + Escova', -9, 'Rafaela', v_method_debit),
      (v_client_1, v_professional_2, 'Escova + Prancha', -13, 'Marina', v_method_pix),
      (v_client_2, v_professional_1, 'Manicure', -21, 'Lívia', v_method_cash)
    ) AS completed(client_id, professional_id, service_name, day_offset, client_first_name, payment_method_id)
  LOOP
    SELECT id, price_cents, duration_minutes, commission_bps
    INTO v_service
    FROM public.services
    WHERE salon_id=v_salon_id AND name=r.service_name;

    INSERT INTO public.appointments (
      salon_id, client_id, professional_id, starts_at, duration_minutes,
      status, total_cents, payment_status, notes, created_by
    )
    VALUES (
      v_salon_id, r.client_id, r.professional_id,
      to_char(v_today + r.day_offset + TIME '14:00', 'YYYY-MM-DD"T"HH24:MI:SS') || '-03:00',
      v_service.duration_minutes, 'completed', v_service.price_cents, 'paid', '', v_owner_id
    )
    RETURNING id INTO v_appointment_id;

    INSERT INTO public.appointment_items (
      salon_id, appointment_id, service_id, service_name,
      price_cents, duration_minutes, commission_bps
    )
    VALUES (
      v_salon_id, v_appointment_id, v_service.id, r.service_name,
      v_service.price_cents, v_service.duration_minutes, v_service.commission_bps
    );

    INSERT INTO public.financial_transactions (
      salon_id, type, description, amount_cents, category_id, appointment_id,
      payment_method_id, status, due_date, paid_date, notes, created_by
    )
    VALUES (
      v_salon_id, 'income', r.service_name || ' · ' || r.client_first_name,
      v_service.price_cents, v_category_services, v_appointment_id,
      r.payment_method_id, 'paid',
      to_char(v_today + r.day_offset, 'YYYY-MM-DD'),
      to_char(v_today + r.day_offset, 'YYYY-MM-DD'), '', v_owner_id
    );

    INSERT INTO public.commissions (salon_id, appointment_id, professional_id, amount_cents, status)
    VALUES (
      v_salon_id, v_appointment_id, r.professional_id,
      ROUND(v_service.price_cents * v_service.commission_bps / 10000.0)::BIGINT,
      'pending'
    );
  END LOOP;

  -- Despesas e recebimento pendente para demonstrar os estados financeiros.
  INSERT INTO public.financial_transactions (
    salon_id, type, description, amount_cents, category_id, payment_method_id,
    status, due_date, paid_date, notes, created_by
  )
  VALUES
    (v_salon_id, 'expense', 'Compra de produtos', 14500, v_category_supplies, v_method_pix, 'paid',
      to_char(v_today - 1, 'YYYY-MM-DD'), to_char(v_today - 1, 'YYYY-MM-DD'), '', v_owner_id),
    (v_salon_id, 'expense', 'Aluguel do espaço', 85000, v_category_rent, v_method_pix, 'paid',
      to_char(v_today - 8, 'YYYY-MM-DD'), to_char(v_today - 8, 'YYYY-MM-DD'), '', v_owner_id),
    (v_salon_id, 'expense', 'Reposição de esmaltes', 9800, v_category_supplies, v_method_pix, 'paid',
      to_char(v_today - 16, 'YYYY-MM-DD'), to_char(v_today - 16, 'YYYY-MM-DD'), '', v_owner_id),
    (v_salon_id, 'expense', 'Conta de energia', 22000, v_category_fixed, v_method_manual, 'pending',
      to_char(v_today + 3, 'YYYY-MM-DD'), NULL, 'Vencimento próximo', v_owner_id),
    (v_salon_id, 'income', 'Pacote de serviços', 18000, v_category_services, v_method_manual, 'pending',
      to_char(v_today - 4, 'YYYY-MM-DD'), NULL, 'Aguardando confirmação manual', v_owner_id);

  -- Três agendamentos futuros confirmados.
  FOR r IN
    SELECT * FROM (VALUES
      (v_client_3, v_professional_2, 'Manicure', 1, TIME '10:00'),
      (v_client_1, v_professional_1, 'Hidratação + Escova', 2, TIME '13:30'),
      (v_client_2, v_professional_2, 'Escova + Prancha', 4, TIME '15:00')
    ) AS upcoming(client_id, professional_id, service_name, day_offset, start_time)
  LOOP
    SELECT id, price_cents, duration_minutes, commission_bps
    INTO v_service
    FROM public.services
    WHERE salon_id=v_salon_id AND name=r.service_name;

    INSERT INTO public.appointments (
      salon_id, client_id, professional_id, starts_at, duration_minutes,
      status, total_cents, payment_status, notes, created_by
    )
    VALUES (
      v_salon_id, r.client_id, r.professional_id,
      to_char(v_today + r.day_offset + r.start_time, 'YYYY-MM-DD"T"HH24:MI:SS') || '-03:00',
      v_service.duration_minutes, 'confirmed', v_service.price_cents, 'pending', '', v_owner_id
    )
    RETURNING id INTO v_appointment_id;

    INSERT INTO public.appointment_items (
      salon_id, appointment_id, service_id, service_name,
      price_cents, duration_minutes, commission_bps
    )
    VALUES (
      v_salon_id, v_appointment_id, v_service.id, r.service_name,
      v_service.price_cents, v_service.duration_minutes, v_service.commission_bps
    );
  END LOOP;

  RAISE NOTICE 'Ambiente demonstrativo criado. Salão ID: %, conta: dona@salaon.local. A senha deverá ser alterada no primeiro acesso.', v_salon_id;
END
$demo$;

COMMIT;
