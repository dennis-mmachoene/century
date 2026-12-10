"use client";

import { Loader2, MapPin, Moon, Sun, Target, Trash2, User } from "lucide-react";
import { useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { NumberStepper } from "@/components/ui/number-stepper";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { useMounted, useThemeSwitch } from "@/components/ui/theme-toggle";
import { ToastProvider, useToast } from "@/components/ui/toast";
import type { Theme } from "@/components/theme-provider";
import type { ActionResult } from "@/lib/action-result";
import {
  deleteAccountAction,
  updateDailyTargetAction,
  updateProfileAction,
  updateTimezoneAction,
} from "../actions";

function Spinner() {
  return <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />;
}

export interface SettingsData {
  name: string;
  email: string;
  dailyTarget: number;
  timezone: string;
  /** All IANA timezones, computed on the server so the list matches on hydration. */
  timezones: string[];
}

const noop = () => () => {};

function useDetectedTimeZone(): string {
  return useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "",
  );
}

function Section({
  icon: Icon,
  tone,
  title,
  description,
  children,
  id,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  description: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <Card as="section" aria-labelledby={id} className="p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span
          className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-muted">{description}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

export function SettingsView({ data }: { data: SettingsData }) {
  return (
    <ToastProvider>
      <SettingsInner data={data} />
    </ToastProvider>
  );
}

function SettingsInner({ data }: { data: SettingsData }) {
  const toast = useToast();
  const mounted = useMounted();
  const { theme, setTheme } = useThemeSwitch();
  const detected = useDetectedTimeZone();
  const tzSelectId = useId();
  const confirmId = useId();

  const [name, setName] = useState(data.name);
  const [target, setTarget] = useState(data.dailyTarget);
  const [timezone, setTimezone] = useState(data.timezone);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const zones =
    detected && !data.timezones.includes(detected) ? [detected, ...data.timezones] : data.timezones;
  const router = useRouter();
  const [busy, setBusy] = useState<null | "profile" | "target" | "timezone" | "delete">(null);
  const [nameError, setNameError] = useState<string[] | undefined>();
  const [deleteError, setDeleteError] = useState<string[] | undefined>();

  /** Runs a save, shows the result, and refreshes server data (header name, dashboard target). */
  async function save<T>(
    which: "profile" | "target" | "timezone",
    action: () => Promise<ActionResult<T>>,
    success: string,
  ): Promise<ActionResult<T>> {
    setBusy(which);
    try {
      const res = await action();
      if (res.ok) {
        toast.show(success);
        router.refresh();
      } else {
        toast.show(res.error.message, undefined, "error");
      }
      return res;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        {/* Profile */}
        <Section
          id="profile-heading"
          icon={User}
          tone="bg-primary-tint text-primary-strong"
          title="Profile"
          description="How Century greets you."
        >
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save("profile", () => updateProfileAction({ name }), "Profile saved").then(
                (res) => setNameError(res.ok ? undefined : res.error.fieldErrors?.name),
              );
            }}
          >
            <TextField
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              errors={nameError}
              maxLength={60}
              autoComplete="name"
            />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Email</span>
              <p className="flex h-14 items-center rounded-2xl border-2 border-dashed border-line px-4 text-muted">
                <span className="truncate">{data.email}</span>
              </p>
            </div>
            <Button
              type="submit"
              pill
              className="self-start"
              disabled={busy === "profile" || name.trim() === data.name}
            >
              {busy === "profile" ? <Spinner /> : null}
              Save profile
            </Button>
          </form>
        </Section>

        {/* Daily target */}
        <Section
          id="target-heading"
          icon={Target}
          tone="bg-lime-tint text-lime-strong"
          title="Daily target"
          description="The number your ring counts up to."
        >
          <NumberStepper
            value={target}
            onChange={setTarget}
            min={10}
            max={1000}
            step={5}
            label="daily target"
            size="lg"
          />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick targets">
            {[50, 100, 150, 200].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTarget(n)}
                aria-pressed={target === n}
                className={`h-11 rounded-full px-4 text-sm font-semibold tabular transition-colors ${
                  target === n ? "bg-ink text-bg" : "bg-surface-2 text-muted hover:text-ink"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <Button
            pill
            className="mt-5"
            disabled={busy === "target" || target === data.dailyTarget}
            onClick={() =>
              void save(
                "target",
                () => updateDailyTargetAction({ dailyTarget: target }),
                `Daily target set to ${target}`,
              )
            }
          >
            {busy === "target" ? <Spinner /> : null}
            Save target
          </Button>
        </Section>

        {/* Timezone */}
        <Section
          id="tz-heading"
          icon={MapPin}
          tone="bg-violet-tint text-violet-strong"
          title="Timezone"
          description="Decides when your day starts and ends."
        >
          <label htmlFor={tzSelectId} className="text-sm font-semibold">
            Your timezone
          </label>
          <select
            id={tzSelectId}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="mt-2 h-14 w-full rounded-2xl border-2 border-transparent bg-surface-2 px-4 text-base focus-visible:border-primary focus-visible:outline-none"
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          {detected && detected !== timezone ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sun-tint px-4 py-3 text-sm">
              <span>
                Your device says{" "}
                <strong className="font-semibold">{detected.replaceAll("_", " ")}</strong>.
              </span>
              <button
                type="button"
                onClick={() => setTimezone(detected)}
                className="h-10 rounded-full bg-surface px-4 font-semibold shadow-card"
              >
                Use this
              </button>
            </div>
          ) : null}
          <Button
            pill
            className="mt-5"
            disabled={busy === "timezone" || timezone === data.timezone}
            onClick={() =>
              void save("timezone", () => updateTimezoneAction({ timezone }), "Timezone saved")
            }
          >
            {busy === "timezone" ? <Spinner /> : null}
            Save timezone
          </Button>
        </Section>

        {/* Appearance */}
        <Section
          id="appearance-heading"
          icon={theme === "dark" && mounted ? Moon : Sun}
          tone="bg-sun-tint text-sun-strong"
          title="Appearance"
          description="Same switch as the sun and moon button in the header."
        >
          {mounted ? (
            <SegmentedControl<Theme>
              label="Theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: "light", label: "Light", icon: Sun },
                { value: "dark", label: "Dark", icon: Moon },
              ]}
            />
          ) : (
            <div className="h-[52px] w-60 rounded-full bg-surface-2" aria-hidden="true" />
          )}
        </Section>
      </div>

      {/* Danger zone */}
      <section
        aria-labelledby="danger-heading"
        className="rounded-[24px] border-2 border-danger/30 bg-danger-tint p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="danger-heading" className="text-lg font-bold tracking-tight text-danger-strong">
              Danger zone
            </h2>
            <p className="mt-1 max-w-lg text-sm">
              Deleting your account permanently erases every set you&apos;ve logged and your sign-in
              details. This can&apos;t be undone.
            </p>
          </div>
          <Button
            variant="danger-solid"
            pill
            onClick={() => {
              setConfirmText("");
              setDeleteOpen(true);
            }}
            className="shrink-0"
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete account
          </Button>
        </div>
      </section>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        description="All your sets, stats and sign-in details will be erased for good."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              pill
              disabled={confirmText !== "DELETE" || busy === "delete"}
              onClick={async () => {
                setBusy("delete");
                // On success the server signs you out and redirects; this only returns on failure.
                const res = await deleteAccountAction({ confirm: confirmText });
                setBusy(null);
                if (!res.ok) setDeleteError([res.error.message]);
              }}
            >
              {busy === "delete" ? <Spinner /> : null}
              {busy === "delete" ? "Deleting" : "Delete forever"}
            </Button>
          </>
        }
      >
        <TextField
          id={confirmId}
          label='Type "DELETE" to confirm'
          value={confirmText}
          onChange={(e) => {
            setConfirmText(e.target.value);
            setDeleteError(undefined);
          }}
          errors={deleteError}
          autoComplete="off"
          spellCheck={false}
        />
      </Modal>
    </div>
  );
}
