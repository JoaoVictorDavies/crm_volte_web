"use client";

import React from "react";
import type { ProductCode } from "@/types/crm";

/**
 * Ícone próprio do Volte CRM (Pin de prospecção em campo + órbita de radar GPS),
 * original para o app instalável (sem copiar o "V" institucional da Volte).
 */
export function VolteMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 128 128" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="crm-mark-bg" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B4E32" />
          <stop offset="100%" stopColor="#222F1C" />
        </linearGradient>
        <linearGradient id="crm-mark-gold" x1="48" y1="38" x2="80" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0B94A" />
          <stop offset="100%" stopColor="#C88A20" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="29" fill="url(#crm-mark-bg)" />
      <circle cx="64" cy="64" r="44" stroke="#D59A30" strokeOpacity="0.34" strokeWidth="3" />
      <path
        d="M84 34 A36 36 0 0 1 84 94"
        stroke="#EDC36E"
        strokeOpacity="0.76"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M44 94 A36 36 0 0 1 44 34"
        stroke="#EDC36E"
        strokeOpacity="0.76"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="64" cy="98" rx="16" ry="4" fill="#12190F" fillOpacity="0.38" />
      <path
        d="M64 32C50.7 32 40 42.7 40 56c0 16.5 18 35.5 22.8 40.3a1.7 1.7 0 0 0 2.4 0C70 91.5 88 72.5 88 56c0-13.3-10.7-24-24-24Z"
        fill="#FAF8F4"
      />
      <circle cx="64" cy="56" r="12.5" fill="url(#crm-mark-gold)" />
      <circle cx="64" cy="56" r="5.2" fill="#2A3824" />
      <circle cx="95" cy="33" r="5" fill="#EDC36E" />
    </svg>
  );
}

export function OFluxoMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 512 512" fill="none" aria-hidden="true">
      <rect x="36" y="36" width="440" height="440" rx="110" fill="#3B4E32" />
      <path
        d="M256 104a152 152 0 0 1 0 304"
        stroke="#D59A30"
        strokeWidth="42"
        strokeLinecap="round"
      />
      <path
        d="M256 408a152 152 0 0 1 0-304"
        stroke="#F7F8F5"
        strokeWidth="42"
        strokeLinecap="round"
      />
      <path d="M256 190v91" stroke="white" strokeWidth="36" strokeLinecap="round" />
      <circle cx="256" cy="342" r="19" fill="white" />
    </svg>
  );
}

export function VolteSempreMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 512 512" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="volte-sempre-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFD60A" />
          <stop offset="100%" stopColor="#FF9F0A" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="115" fill="url(#volte-sempre-grad)" />
      <g stroke="white" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round">
        <path d="M100 160 178 330 256 160 256 275" />
        <path d="M256 345v.01" />
        <path d="M412 180c-30-50-100-10-50 75s-20 125-50 75" />
      </g>
    </svg>
  );
}

export function ProductBadge({
  product,
  size = "sm",
}: {
  product: ProductCode;
  size?: "xs" | "sm" | "md";
}) {
  const isFluxo = product === "ofluxo";
  const iconCls = size === "xs" ? "w-3.5 h-3.5" : size === "md" ? "w-5 h-5" : "w-4 h-4";
  const padCls =
    size === "xs"
      ? "px-2 py-0.5 text-[11px]"
      : size === "md"
      ? "px-3 py-1.5 text-sm"
      : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-tight border ${padCls} ${
        isFluxo
          ? "bg-[#263322] text-[#FAF8F4] border-[#3B4E32]"
          : "bg-[#FFF5D6] text-[#7A4B00] border-[#F0C764]"
      }`}
    >
      {isFluxo ? <OFluxoMark className={iconCls} /> : <VolteSempreMark className={iconCls} />}
      <span>{isFluxo ? "O!Fluxo" : "Volte!Sempre."}</span>
    </span>
  );
}
