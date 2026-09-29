import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { ApiError } from "../lib/api";
import { SEGMENTS } from "../lib/labels";
import { formatPhone, onlyDigits } from "../lib/format";
import type { BusinessSegment } from "../lib/types";
import { AuthLayout } from "../components/layout/AuthLayout";
import { Input, Select } from "../components/ui/Field";
import { Button } from "../components/ui/Button";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    businessName: "",
    segment: "" as BusinessSegment | "",
    telefone: "",
    ownerName: "",
    email: "",
    password: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (form.businessName.trim().length < 2) e.businessName = "Informe o nome do negócio";
    if (!form.segment) e.segment = "Escolha o tipo de negócio";
    const phone = onlyDigits(form.telefone);
    if (phone.length < 10 || phone.length > 11) e.telefone = "Informe um WhatsApp com DDD";
    if (form.ownerName.trim().length < 2) e.ownerName = "Informe seu nome";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "E-mail inválido";
    if (form.password.length < 8) e.password = "Use pelo menos 8 caracteres";
    if (!form.acceptTerms) e.acceptTerms = "É preciso aceitar os termos para continuar";
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await signup({
        businessName: form.businessName.trim(),
        segment: form.segment as BusinessSegment,
        ownerName: form.ownerName.trim(),
        email: form.email.trim(),
        telefone: phone,
        password: form.password,
        acceptTerms: form.acceptTerms,
      });
      navigate("/app?bemvindo=1", { replace: true });
    } catch (err) {
      setErrors(err instanceof ApiError ? err.fieldErrors ?? { form: err.message } : { form: "Não foi possível criar sua conta." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout footer={<>Já tem conta? <Link to="/entrar" className="font-medium text-ink underline underline-offset-2">Entrar</Link></>}>
      <h1 className="text-lg font-semibold">Criar conta</h1>
      <p className="mt-1 text-[13px] text-ink-soft">14 dias grátis. Não pedimos cartão de crédito.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <Input label="Nome do negócio" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} error={errors.businessName} autoFocus />
        <Select label="Tipo de negócio" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value as BusinessSegment })} error={errors.segment}>
          <option value="" disabled>Selecione</option>
          {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        <Input label="WhatsApp do negócio" inputMode="tel" placeholder="(11) 91234-5678" value={formatPhone(form.telefone)}
          onChange={(e) => setForm({ ...form, telefone: onlyDigits(e.target.value) })} error={errors.telefone} />

        <div className="border-t border-line pt-4" />

        <Input label="Seu nome" autoComplete="name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} error={errors.ownerName} />
        <Input label="E-mail" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Input label="Senha" type="password" autoComplete="new-password" hint="mínimo 8 caracteres" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />

        {errors.form && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{errors.form}</p>}

        <label className="flex items-start gap-2.5 text-[13px] text-ink-soft">
          <input type="checkbox" checked={form.acceptTerms} onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })} className="mt-0.5 h-4 w-4 accent-ink" />
          <span>
            Li e aceito os <Link to="/termos" target="_blank" className="text-ink underline underline-offset-2">Termos de Uso</Link> e a{" "}
            <Link to="/privacidade" target="_blank" className="text-ink underline underline-offset-2">Política de Privacidade</Link>.
          </span>
        </label>
        {errors.acceptTerms && <p className="-mt-2 text-xs text-red-600">{errors.acceptTerms}</p>}

        <Button type="submit" size="lg" loading={loading} className="w-full">Criar conta</Button>
      </form>
    </AuthLayout>
  );
}
