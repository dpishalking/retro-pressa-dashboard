"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Plus, RefreshCw, Trash2, UserCog, X } from "lucide-react";
import { accessLevelLabel, accessLevelScope } from "@/lib/auth/access";
import { canAccessUserManagement } from "@/lib/auth/admin-users-auth";
import { HUB_PATH } from "@/lib/auth/routes";
import { useAuth } from "@/components/auth-provider";
import type { AccessLevel, AppUserPublic, MopPayTrack } from "@/types/auth";
import type { BitrixRosterEntry } from "@/lib/manager-cabinet/types";

type PayTrackChoice = "auto" | "regular";

type UserFormState = {
  login: string;
  password: string;
  name: string;
  accessLevel: AccessLevel;
  active: boolean;
  bitrixUserId: string;
  mopPayTrack: PayTrackChoice;
  internshipStartedOn: string;
  approvedAt: string | null;
};

function rigaToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Riga" }).format(new Date());
}

function emptyUserForm(): UserFormState {
  return {
    login: "",
    password: "",
    name: "",
    accessLevel: "mop",
    active: true,
    bitrixUserId: "",
    mopPayTrack: "auto",
    internshipStartedOn: rigaToday(),
    approvedAt: null
  };
}

function formPayTrack(user: AppUserPublic): PayTrackChoice {
  if (user.accessLevel !== "mop") return "auto";
  if (user.mopPayTrack === "regular" || user.approvedAt) return "regular";
  return "auto";
}

function mopPayStageLabel(user: AppUserPublic): string {
  if (user.accessLevel !== "mop") return "—";
  if (user.mopPayTrack === "regular" || user.approvedAt) return "Общие";
  if (user.mopPayTrack === "internship") return "Стажировка";
  if (user.mopPayTrack === "trial") return "Тест";
  return "Старт 3+5";
}

function formatRegisteredAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Riga",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function accountStatusLabel(user: AppUserPublic): string {
  if (user.registrationPending) return "Ожидает одобрения";
  if (user.registrationRejected) return "Отклонена";
  return user.active ? "Активен" : "Отключён";
}

function generatePassword(length = 14): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

function buildAccessMessage(input: {
  origin: string;
  login: string;
  password: string;
  name: string;
  accessLevel: AccessLevel;
  active: boolean;
  isEdit: boolean;
}): string {
  const loginUrl = input.origin || "https://rp-bi.site";
  const displayName = input.name.trim() || input.login.trim() || "—";
  const passwordLine = input.password.trim()
    ? input.password.trim()
    : input.isEdit
      ? "без изменений (если не задавали новый пароль)"
      : "— укажите пароль выше —";

  return [
    "Retro Pressa — доступ к кабинету",
    "",
    `Ссылка для входа: ${loginUrl}/`,
    `Логин: ${input.login.trim() || "—"}`,
    `Пароль: ${passwordLine}`,
    `Имя: ${displayName}`,
    `Уровень доступа: ${accessLevelLabel(input.accessLevel)}`,
    `Доступные разделы: ${accessLevelScope(input.accessLevel)}`,
    `Статус: ${input.active ? "активен" : "отключён"}`,
    "",
    input.accessLevel === "mop"
      ? "После входа откроется кабинет со шпаргалками, обучением и мотивацией."
      : "После входа откроется рабочий кабинет."
  ].join("\n");
}

export function AdminUsersPanel() {
  const { user: viewer } = useAuth();
  const isFullAdmin = viewer?.accessLevel === "admin";
  const isRopManager = viewer?.accessLevel === "rop";
  const canManageManagersOnly = isRopManager;
  const [users, setUsers] = useState<AppUserPublic[]>([]);
  const [bitrixManagers, setBitrixManagers] = useState<BitrixRosterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UserFormState>(emptyUserForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [registrationAction, setRegistrationAction] = useState<{
    id: string;
    action: "approve" | "reject";
    state: "loading" | "ok" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const accessMessage = useMemo(
    () =>
      buildAccessMessage({
        origin,
        login: form.login,
        password: form.password,
        name: form.name,
        accessLevel: form.accessLevel,
        active: form.active,
        isEdit: Boolean(editingId)
      }),
    [origin, form, editingId]
  );

  const pendingUsers = useMemo(
    () => users.filter((user) => user.registrationPending),
    [users]
  );

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/users");
      const data = (await response.json()) as {
        users?: AppUserPublic[];
        bitrixManagers?: BitrixRosterEntry[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Не удалось загрузить пользователей");
      setUsers(data.users ?? []);
      setBitrixManagers(data.bitrixManagers ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const startEdit = (user: AppUserPublic) => {
    if (canManageManagersOnly && user.accessLevel !== "mop") return;
    setEditingId(user.id);
    setForm({
      login: user.login,
      password: "",
      name: user.name,
      accessLevel: user.accessLevel,
      active: user.active,
      bitrixUserId: user.bitrixUserId ?? "",
      mopPayTrack: formPayTrack(user),
      internshipStartedOn: user.internshipStartedOn || rigaToday(),
      approvedAt: user.approvedAt
    });
    setCopied(false);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyUserForm());
    setCopied(false);
  };

  const handleGeneratePassword = () => {
    setForm((prev) => ({ ...prev, password: generatePassword() }));
    setCopied(false);
  };

  const handleCopyAccess = async () => {
    try {
      await navigator.clipboard.writeText(accessMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Не удалось скопировать текст. Скопируйте вручную из поля ниже.");
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const accessLevel = canManageManagersOnly ? "mop" : form.accessLevel;
      const mopPay: {
        mopPayTrack?: MopPayTrack | null;
        internshipStartedOn?: string | null;
        approvedAt?: string | null;
      } =
        accessLevel === "mop"
          ? {
              mopPayTrack: form.mopPayTrack,
              internshipStartedOn: form.internshipStartedOn || null,
              approvedAt: form.mopPayTrack === "regular" ? form.approvedAt || new Date().toISOString() : null
            }
          : { mopPayTrack: null, internshipStartedOn: null, approvedAt: null };

      const payload = editingId
        ? {
            id: editingId,
            login: form.login,
            name: form.name,
            accessLevel,
            active: form.active,
            bitrixUserId: form.bitrixUserId,
            ...mopPay,
            ...(form.password ? { password: form.password } : {})
          }
        : {
            login: form.login,
            password: form.password,
            name: form.name,
            accessLevel,
            active: form.active,
            bitrixUserId: form.bitrixUserId,
            ...mopPay
          };

      const response = await fetch("/api/admin/users", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось сохранить пользователя");

      resetForm();
      await loadUsers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveRegular = async () => {
    if (!editingId) return;
    setSaving(true);
    setError(null);
    try {
      const approvedAt = form.approvedAt || new Date().toISOString();
      const response = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          login: form.login,
          name: form.name,
          accessLevel: "mop",
          active: form.active,
          bitrixUserId: form.bitrixUserId,
          mopPayTrack: "regular",
          internshipStartedOn: form.internshipStartedOn || null,
          approvedAt,
          ...(form.password ? { password: form.password } : {})
        })
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось одобрить менеджера");
      setForm((prev) => ({ ...prev, mopPayTrack: "regular", approvedAt }));
      await loadUsers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleRegistrationDecision = async (id: string, action: "approve" | "reject") => {
    if (action === "reject" && !window.confirm("Отклонить заявку? Человек увидит, что заявка отклонена, и сможет зарегистрироваться снова.")) return;
    setRegistrationAction({
      id,
      action,
      state: "loading",
      message: action === "approve" ? "Одобряю..." : "Отклоняю..."
    });
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action })
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось обработать заявку");
      if (editingId === id) resetForm();
      setRegistrationAction({
        id,
        action,
        state: "ok",
        message: action === "approve" ? "Одобрено" : "Заявка отклонена"
      });
      await loadUsers();
    } catch (decisionError) {
      setRegistrationAction({
        id,
        action,
        state: "error",
        message: decisionError instanceof Error ? decisionError.message : "Ошибка"
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Удалить пользователя?")) return;
    setError(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Не удалось удалить пользователя");
      if (editingId === id) resetForm();
      await loadUsers();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Ошибка удаления");
    }
  };

  if (!viewer || !canAccessUserManagement(viewer.accessLevel)) {
    return (
      <main className="mx-auto w-[min(1100px,calc(100%-32px))] py-8">
        <div className="card p-8 text-sm text-slate-700">У вашего аккаунта нет доступа к управлению пользователями.</div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-[min(1100px,calc(100%-32px))] py-8">
      <header className="mb-8">
        <Link href={HUB_PATH} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft size={16} />
          В кабинет
        </Link>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <UserCog size={24} />
          </div>
          <div>
            <p className="text-sm font-extrabold uppercase tracking-normal text-violet-600">
              {isFullAdmin ? "Администрирование" : "Кабинет РОП"}
            </p>
            <h1 className="text-3xl font-black text-slate-950">
              {isFullAdmin ? "Управление доступами" : "Аккаунты менеджеров"}
            </h1>
          </div>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          {isFullAdmin
            ? "Создавайте пользователей и назначайте уровни доступа: администратор видит всё, РОП — аналитику и команду, менеджер — обучение и мотивацию. Самостоятельная регистрация сразу открывает вход."
            : "Создавайте аккаунты менеджеров. Самостоятельная регистрация сразу открывает вход. РОП может заводить только менеджеров."}
        </p>
      </header>

      {pendingUsers.length > 0 ? (
        <section className="card mb-8 border-amber-200 bg-amber-50/70 p-6">
          <h2 className="text-lg font-black text-slate-950">Заявки на регистрацию</h2>
          <p className="mt-1 text-sm text-slate-600">
            Новые менеджеры зарегистрировались сами. Одобрите доступ к обучению и базе знаний или отклоните заявку.
          </p>
          <div className="mt-4 space-y-3">
            {pendingUsers.map((user) => {
              const busy = registrationAction?.id === user.id && registrationAction.state === "loading";
              return (
                <div
                  key={user.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3"
                >
                  <div>
                    <p className="font-bold text-slate-950">{user.name}</p>
                    <p className="text-sm text-slate-500">логин: {user.login}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRegistrationDecision(user.id, "approve")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Check size={14} />
                      {busy && registrationAction.action === "approve" ? "Одобряю..." : "Одобрить"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRegistrationDecision(user.id, "reject")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <X size={14} />
                      {busy && registrationAction.action === "reject" ? "Отклоняю..." : "Отклонить"}
                    </button>
                  </div>
                  {registrationAction?.id === user.id ? (
                    <p
                      className={`w-full text-xs ${
                        registrationAction.state === "error" ? "text-red-700" : "text-slate-500"
                      }`}
                    >
                      {registrationAction.message}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mb-8 grid gap-6 lg:grid-cols-[360px,1fr]">
        <form className="card h-fit p-6" onSubmit={handleSubmit}>
          <h2 className="mb-4 text-lg font-black text-slate-950">
            {editingId ? "Редактировать менеджера" : isFullAdmin ? "Новый пользователь" : "Новый менеджер"}
          </h2>

          <div className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              Логин
              <input
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                value={form.login}
                onChange={(event) => setForm((prev) => ({ ...prev, login: event.target.value }))}
                required
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              {editingId ? "Новый пароль (необязательно)" : "Пароль"}
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                  value={form.password}
                  onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                  required={!editingId}
                />
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  title="Сгенерировать пароль"
                >
                  <RefreshCw size={14} />
                  Сгенерировать
                </button>
              </div>
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Имя
              <input
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>

            {form.accessLevel === "mop" || canManageManagersOnly ? (
              <label className="block text-sm font-semibold text-slate-700">
                Менеджер в Bitrix
                <select
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                  value={form.bitrixUserId}
                  onChange={(event) => setForm((prev) => ({ ...prev, bitrixUserId: event.target.value }))}
                >
                  <option value="">Не привязан</option>
                  {bitrixManagers.map((row) => (
                    <option key={row.bitrixId} value={row.bitrixId}>
                      {row.name} ({row.bitrixId})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {form.accessLevel === "mop" || canManageManagersOnly ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <label className="block text-sm font-semibold text-slate-700">
                  Условия оплаты
                  <select
                    className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                    value={form.mopPayTrack}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        mopPayTrack: event.target.value as PayTrackChoice,
                        approvedAt: event.target.value === "regular" ? prev.approvedAt : null
                      }))
                    }
                  >
                    <option value="auto">Авто: стажировка 3 дня → тест 5 дней</option>
                    <option value="regular">Сразу общие условия</option>
                  </select>
                </label>
                {form.mopPayTrack === "auto" ? (
                  <label className="block text-sm font-semibold text-slate-700">
                    Первый день стажировки
                    <input
                      type="date"
                      className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                      value={form.internshipStartedOn}
                      onChange={(event) => setForm((prev) => ({ ...prev, internshipStartedOn: event.target.value }))}
                      required
                    />
                  </label>
                ) : null}
                <p className="text-xs leading-5 text-slate-600">
                  3 дня — 11% с оплаченных сделок. Потом 5 дней подряд — 10%, и 8 000 ₽ (в евро по курсу ЦБ), если за эти 5 дней 5 продаж. Общие условия (оклад и бонусы) — после кнопки «Одобрить».
                </p>
                {editingId && form.mopPayTrack !== "regular" ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleApproveRegular()}
                    className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    {saving ? "Сохранение..." : "Одобрить на общие условия"}
                  </button>
                ) : null}
              </div>
            ) : null}

            {isFullAdmin ? (
              <label className="block text-sm font-semibold text-slate-700">
                Уровень доступа
                <select
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
                  value={form.accessLevel}
                  onChange={(event) => setForm((prev) => ({ ...prev, accessLevel: event.target.value as AccessLevel }))}
                >
                  <option value="admin">Администратор — все разделы</option>
                  <option value="rop">РОП — всё как у администратора, без квиз-онбординга</option>
                  <option value="mop">Менеджер — обучение, мотивация, база знаний</option>
                </select>
              </label>
            ) : (
              <p className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
                Уровень доступа: <span className="font-bold">Менеджер — обучение, мотивация, база знаний</span>
              </p>
            )}

            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((prev) => ({ ...prev, active: event.target.checked }))}
              />
              Аккаунт активен
            </label>
          </div>

          <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-black text-violet-950">Сообщение для пересылки</h3>
              <button
                type="button"
                onClick={() => void handleCopyAccess()}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-700"
              >
                <Copy size={14} />
                {copied ? "Скопировано" : "Скопировать"}
              </button>
            </div>
            <textarea
              readOnly
              rows={11}
              value={accessMessage}
              className="w-full resize-none rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs leading-5 text-slate-700"
            />
          </div>

          {error ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              <Plus size={16} />
              {saving ? "Сохранение..." : editingId ? "Сохранить" : "Создать"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[var(--line)] bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Отмена
              </button>
            ) : null}
          </div>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-[var(--line)] px-6 py-4">
            <h2 className="text-lg font-black text-slate-950">{canManageManagersOnly ? "Менеджеры" : "Пользователи"}</h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Логин</th>
                  <th>Имя</th>
                  <th>Регистрация</th>
                  <th>Bitrix</th>
                  <th>Доступ</th>
                  <th>Оплата</th>
                  <th>Статус</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8}>Загрузка...</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={8}>{canManageManagersOnly ? "Менеджеров пока нет" : "Пользователей пока нет"}</td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.login}</td>
                      <td>{user.name}</td>
                      <td className="whitespace-nowrap">{formatRegisteredAt(user.createdAt)}</td>
                      <td>
                        {bitrixManagers.find((row) => row.bitrixId === user.bitrixUserId)?.name ||
                          user.bitrixUserId ||
                          "—"}
                      </td>
                      <td>{accessLevelLabel(user.accessLevel)}</td>
                      <td>{mopPayStageLabel(user)}</td>
                      <td>{accountStatusLabel(user)}</td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(user)}
                            className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-semibold text-slate-700"
                          >
                            Изменить
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(user.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700"
                          >
                            <Trash2 size={14} />
                            Удалить
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
