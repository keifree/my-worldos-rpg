"use client";

import {
  Activity,
  Backpack,
  Clock,
  Coins,
  Cpu,
  Flag,
  Heart,
  MapPin,
  Shield,
  Sparkles,
  User,
} from "lucide-react";
import { SaveData } from "@/types/game";

interface LeftStatusPanelProps {
  saveData: SaveData;
}

function getResourceIcon(key: string) {
  if (key.includes("資金") || key.includes("金") || key.includes("クレジット")) {
    return <Coins className="h-3.5 w-3.5 text-amber-400" />;
  }
  if (key.includes("体力") || key.includes("HP") || key.includes("健康")) {
    return <Heart className="h-3.5 w-3.5 text-rose-400" />;
  }
  if (key.includes("信用") || key.includes("評価") || key.includes("名声")) {
    return <Shield className="h-3.5 w-3.5 text-cyan-400" />;
  }
  return <Activity className="h-3.5 w-3.5 text-emerald-400" />;
}

function getRelationColor(relation: number): {
  bar: string;
  text: string;
  label: string;
} {
  if (relation >= 40) {
    return {
      bar: "bg-emerald-400",
      text: "text-emerald-300",
      label: "友好",
    };
  }
  if (relation >= 10) {
    return {
      bar: "bg-cyan-400",
      text: "text-cyan-300",
      label: "良好",
    };
  }
  if (relation > -15) {
    return {
      bar: "bg-slate-400",
      text: "text-slate-300",
      label: "中立",
    };
  }
  if (relation > -50) {
    return {
      bar: "bg-amber-400",
      text: "text-amber-300",
      label: "警戒",
    };
  }
  return {
    bar: "bg-rose-500",
    text: "text-rose-400",
    label: "敵対",
  };
}

export function LeftStatusPanel({ saveData }: LeftStatusPanelProps) {
  const { player, factions, active_flags, date_time, turn } = saveData;

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/75 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-cyan-400" />
          <h2 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
            Player & World State
          </h2>
        </div>
        <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-cyan-300 border border-cyan-500/30">
          TURN {turn}
        </span>
      </div>

      <div className="worldos-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {/* 時刻・現在地・プロフィール */}
        <section className="space-y-2.5 rounded-lg border border-slate-800/90 bg-slate-950/60 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono text-cyan-400/90">PROTAGONIST</p>
              <h3 className="text-base font-bold text-slate-100">{player.name}</h3>
            </div>
          </div>

          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Clock className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
              <span className="font-mono">{date_time}</span>
            </div>
            <div className="flex items-start gap-2 text-slate-300">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{player.location}</span>
            </div>
          </div>

          <div className="mt-2 rounded border border-slate-800 bg-slate-900/80 px-2.5 py-2 text-xs text-slate-300">
            <span className="mr-1.5 font-mono text-[10px] text-slate-400">STATUS:</span>
            {player.status_summary}
          </div>

          {player.persona && (
            <div className="rounded border border-cyan-500/20 bg-cyan-950/20 px-2.5 py-2 text-[11px] leading-relaxed text-slate-300">
              <span className="mr-1.5 font-mono text-[10px] font-semibold text-cyan-400">
                PERSONA:
              </span>
              {player.persona}
            </div>
          )}
        </section>

        {/* 所持リソース */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span>リソース</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(player.resources).map(([key, value]) => (
              <div
                key={key}
                className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-slate-950/50 px-3 py-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  {getResourceIcon(key)}
                  <span className="truncate">{key}</span>
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-slate-100">
                  {value.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* スキル一覧 */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>スキル / 特性</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {player.skills.length > 0 ? (
              player.skills.map((skill, idx) => (
                <span
                  key={`${skill}-${idx}`}
                  className="inline-flex items-center rounded-md border border-cyan-500/25 bg-cyan-950/40 px-2.5 py-1 text-xs text-cyan-200"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">習得スキルなし</span>
            )}
          </div>
        </section>

        {/* 所持品一覧 */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <Backpack className="h-3.5 w-3.5 text-emerald-400" />
            <span>所持品 / インベントリ</span>
          </div>
          <ul className="space-y-1">
            {(player.inventory ?? []).length > 0 ? (
              (player.inventory ?? []).map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-center gap-2 rounded-md border border-emerald-500/20 bg-emerald-950/20 px-2.5 py-1.5 text-xs text-emerald-100"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span className="leading-snug">{item}</span>
                </li>
              ))
            ) : (
              <li className="text-xs text-slate-500">所持品なし</li>
            )}
          </ul>
        </section>

        {/* 勢力状況・関係値ゲージ */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
            <span>勢力関係 & 支配状況</span>
          </div>
          <div className="space-y-2.5">
            {Object.entries(factions).map(([name, info]) => {
              const style = getRelationColor(info.relation);
              // -100 ~ 100 を 0% ~ 100% にマッピング
              const percent = Math.max(
                0,
                Math.min(100, Math.round(((info.relation + 100) / 200) * 100))
              );
              return (
                <div
                  key={name}
                  className="rounded-lg border border-slate-800/90 bg-slate-950/50 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {name}
                    </span>
                    <span className={`font-mono text-xs font-semibold ${style.text}`}>
                      {info.relation > 0 ? `+${info.relation}` : info.relation}{" "}
                      <span className="text-[10px] opacity-80">({style.label})</span>
                    </span>
                  </div>

                  {/* ゲージバー（中央が0ライン） */}
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                      style={{ width: `${percent}%` }}
                    />
                    <div className="absolute top-0 left-1/2 h-full w-px bg-slate-500/60" />
                  </div>

                  <p className="text-[11px] font-medium text-cyan-300/80">
                    {info.control}
                  </p>
                  {info.description && (
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      {info.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* アクティブな世界法則・フラグ */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <Flag className="h-3.5 w-3.5 text-amber-400" />
            <span>アクティブフラグ / 世界法則</span>
          </div>
          <ul className="space-y-1.5">
            {active_flags.length > 0 ? (
              active_flags.map((flag, idx) => (
                <li
                  key={`${flag}-${idx}`}
                  className="flex items-start gap-2 rounded-md border border-amber-500/20 bg-amber-950/20 px-2.5 py-2 text-xs text-amber-200/90"
                >
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  <span className="leading-relaxed">{flag}</span>
                </li>
              ))
            ) : (
              <li className="text-xs text-slate-500">有効なフラグはありません</li>
            )}
          </ul>
        </section>
      </div>
    </aside>
  );
}
