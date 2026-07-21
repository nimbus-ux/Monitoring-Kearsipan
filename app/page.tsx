"use client";

import {
  Archive,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  Database,
  FileDown,
  FileSearch,
  Github,
  Home,
  Menu,
  RefreshCw,
  ScanLine,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import type { ChangeEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";

type ArchiveRow = {
  period: string;
  unit: string;
  totalArchives: number;
  registrationRate: number;
  backlog: number;
  mediaCompleted: number;
  requests: number;
  slaMet: number;
};

type LoadState = "loading" | "ready" | "error";

const DEFAULT_SOURCE = "/data/monitoring-kearsipan.csv";
const SOURCE_KEY = "archive-dashboard-source";

const numberFormat = new Intl.NumberFormat("id-ID");
const compactFormat = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function parseNumber(value = "0") {
  const clean = value.trim().replace(/\s/g, "");
  if (clean.includes(",") && clean.includes(".")) {
    return Number(clean.replace(/\./g, "").replace(",", ".")) || 0;
  }
  if (clean.includes(",")) return Number(clean.replace(",", ".")) || 0;
  return Number(clean) || 0;
}

function parseCsvLine(line: string, delimiter: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values;
}

function parseCsv(text: string): ArchiveRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) throw new Error("Spreadsheet belum memiliki data.");

  const delimiter =
    (lines[0].match(/;/g)?.length ?? 0) >
    (lines[0].match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const headers = parseCsvLine(lines[0], delimiter).map((header) =>
    header.toLowerCase().trim(),
  );
  const required = [
    "periode",
    "unit",
    "total_arsip",
    "registrasi_elarch_persen",
    "backlog_alih_media",
    "alih_media_selesai",
    "permintaan_dokumen",
    "sla_terpenuhi",
  ];

  const missing = required.filter((header) => !headers.includes(header));
  if (missing.length) {
    throw new Error(`Kolom belum lengkap: ${missing.join(", ")}`);
  }

  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line, delimiter);
    const record = Object.fromEntries(
      headers.map((header, index) => [header, values[index] ?? ""]),
    );
    return {
      period: record.periode,
      unit: record.unit,
      totalArchives: parseNumber(record.total_arsip),
      registrationRate: parseNumber(record.registrasi_elarch_persen),
      backlog: parseNumber(record.backlog_alih_media),
      mediaCompleted: parseNumber(record.alih_media_selesai),
      requests: parseNumber(record.permintaan_dokumen),
      slaMet: parseNumber(record.sla_terpenuhi),
    };
  });
}

function normalizeGithubUrl(value: string) {
  const trimmed = value.trim();
  const githubMatch = trimmed.match(
    /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+\.csv)(?:\?.*)?$/i,
  );
  if (githubMatch) {
    const [, owner, repo, branch, path] = githubMatch;
    return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
  }
  return trimmed;
}

function periodLabel(period: string) {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

function formatTime(date: Date | null) {
  if (!date) return "Belum tersinkron";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
    timeZoneName: "short",
  }).format(date);
}

function getSourceLabel(source: string) {
  if (source === DEFAULT_SOURCE) return "Data contoh dalam repository";
  try {
    const url = new URL(source);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : url.hostname;
  } catch {
    return "File CSV lokal";
  }
}

function TrendChart({
  data,
}: {
  data: Array<{
    period: string;
    total: number;
    registered: number;
    completed: number;
  }>;
}) {
  const width = 850;
  const height = 330;
  const plot = { left: 58, right: 822, top: 20, bottom: 278 };
  const maxValue = Math.max(...data.map((item) => item.total), 1) * 1.12;
  const x = (index: number) =>
    plot.left +
    (index * (plot.right - plot.left)) / Math.max(data.length - 1, 1);
  const y = (value: number) =>
    plot.bottom - (value / maxValue) * (plot.bottom - plot.top);
  const pathFor = (key: "total" | "registered" | "completed") =>
    data
      .map((item, index) =>
        `${index === 0 ? "M" : "L"} ${x(index)} ${y(item[key])}`,
      )
      .join(" ");
  const areaPath = data.length
    ? `${pathFor("total")} L ${x(data.length - 1)} ${plot.bottom} L ${x(0)} ${plot.bottom} Z`
    : "";
  const series = [
    { key: "total" as const, color: "#0876f9", label: "Total arsip" },
    {
      key: "registered" as const,
      color: "#13a667",
      label: "Registrasi ELARCH",
    },
    {
      key: "completed" as const,
      color: "#f5a800",
      label: "Alih media selesai",
    },
  ];

  return (
    <div className="chart-wrap">
      <div className="chart-legend" aria-label="Legenda grafik">
        {series.map((item) => (
          <span key={item.key}>
            <i style={{ background: item.color }} /> {item.label}
          </span>
        ))}
      </div>
      <svg
        className="trend-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Grafik tren total arsip, registrasi ELARCH, dan alih media selesai"
      >
        <defs>
          <linearGradient id="blueArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0876f9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0876f9" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const value = maxValue * tick;
          const yPos = y(value);
          return (
            <g key={tick}>
              <line
                x1={plot.left}
                x2={plot.right}
                y1={yPos}
                y2={yPos}
                stroke="#dce5f0"
                strokeDasharray="3 5"
              />
              <text x="48" y={yPos + 4} textAnchor="end" className="axis-label">
                {compactFormat.format(value)}
              </text>
            </g>
          );
        })}
        <path d={areaPath} fill="url(#blueArea)" />
        {series.map((item) => (
          <g key={item.key}>
            <path
              d={pathFor(item.key)}
              fill="none"
              stroke={item.color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {data.map((point, index) => (
              <circle
                key={`${item.key}-${point.period}`}
                cx={x(index)}
                cy={y(point[item.key])}
                r="4.5"
                fill={item.color}
                stroke="white"
                strokeWidth="2"
              >
                <title>{`${item.label}, ${periodLabel(point.period)}: ${numberFormat.format(point[item.key])}`}</title>
              </circle>
            ))}
          </g>
        ))}
        {data.map((item, index) => (
          <text
            key={item.period}
            x={x(index)}
            y="312"
            textAnchor="middle"
            className="axis-label axis-month"
          >
            {periodLabel(item.period).split(" ")[0].slice(0, 3)}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function HomePage() {
  const [rows, setRows] = useState<ArchiveRow[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [source, setSource] = useState(DEFAULT_SOURCE);
  const [sourceDraft, setSourceDraft] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("Semua unit");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadData = useCallback(async (requestedSource: string, quiet = false) => {
    if (!quiet) setLoadState("loading");
    setError("");
    try {
      const response = await fetch(requestedSource, { cache: "no-store" });
      if (!response.ok) throw new Error(`File tidak dapat dibaca (${response.status}).`);
      const parsed = parseCsv(await response.text());
      if (!parsed.length) throw new Error("Spreadsheet tidak berisi baris data.");
      setRows(parsed);
      setLastUpdated(new Date());
      setLoadState("ready");
    } catch (caught) {
      setLoadState("error");
      setError(
        caught instanceof Error
          ? caught.message
          : "Terjadi kendala saat membaca spreadsheet.",
      );
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(SOURCE_KEY) || DEFAULT_SOURCE;
    const initialTimer = window.setTimeout(() => {
      void loadData(saved).then(() => {
        setSource(saved);
        setSourceDraft(saved === DEFAULT_SOURCE ? "" : saved);
      });
    }, 0);
    return () => {
      window.clearTimeout(initialTimer);
    };
  }, [loadData]);

  useEffect(() => {
    if (!source.startsWith("/") && !source.startsWith("http")) return;
    const refreshTimer = window.setInterval(
      () => void loadData(source, true),
      300_000,
    );
    return () => window.clearInterval(refreshTimer);
  }, [loadData, source]);

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [settingsOpen]);

  const periods = useMemo(
    () => [...new Set(rows.map((row) => row.period))].sort(),
    [rows],
  );
  const units = useMemo(
    () => [...new Set(rows.map((row) => row.unit))].sort(),
    [rows],
  );

  const activePeriod = periods.includes(selectedPeriod)
    ? selectedPeriod
    : periods[periods.length - 1] || "";

  const periodRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          row.period === activePeriod &&
          (selectedUnit === "Semua unit" || row.unit === selectedUnit),
      ),
    [rows, activePeriod, selectedUnit],
  );

  const metrics = useMemo(() => {
    const total = periodRows.reduce((sum, row) => sum + row.totalArchives, 0);
    const registration = periodRows.length
      ? periodRows.reduce((sum, row) => sum + row.registrationRate, 0) /
        periodRows.length
      : 0;
    const backlog = periodRows.reduce((sum, row) => sum + row.backlog, 0);
    const requests = periodRows.reduce((sum, row) => sum + row.requests, 0);
    const slaMet = periodRows.reduce((sum, row) => sum + row.slaMet, 0);
    return {
      total,
      registration,
      backlog,
      sla: requests ? (slaMet / requests) * 100 : 0,
    };
  }, [periodRows]);

  const trendData = useMemo(
    () =>
      periods.map((period) => {
        const matching = rows.filter(
          (row) =>
            row.period === period &&
            (selectedUnit === "Semua unit" || row.unit === selectedUnit),
        );
        return {
          period,
          total: matching.reduce((sum, row) => sum + row.totalArchives, 0),
          registered: matching.reduce(
            (sum, row) =>
              sum + (row.totalArchives * row.registrationRate) / 100,
            0,
          ),
          completed: matching.reduce(
            (sum, row) => sum + row.mediaCompleted,
            0,
          ),
        };
      }),
    [periods, rows, selectedUnit],
  );

  const applySource = async () => {
    const nextSource = normalizeGithubUrl(sourceDraft || DEFAULT_SOURCE);
    if (
      nextSource !== DEFAULT_SOURCE &&
      !/^https:\/\/(raw\.githubusercontent\.com|github\.com)\//i.test(nextSource)
    ) {
      setError("Gunakan tautan file CSV dari repository GitHub.");
      setLoadState("error");
      return;
    }
    setSource(nextSource);
    setSourceDraft(nextSource === DEFAULT_SOURCE ? "" : nextSource);
    window.localStorage.setItem(SOURCE_KEY, nextSource);
    await loadData(nextSource);
    setSettingsOpen(false);
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseCsv(await file.text());
      setRows(parsed);
      setSource(file.name);
      setSelectedPeriod("");
      setLastUpdated(new Date());
      setLoadState("ready");
      setError("");
      setSettingsOpen(false);
    } catch (caught) {
      setLoadState("error");
      setError(caught instanceof Error ? caught.message : "File tidak dapat dibaca.");
    }
  };

  const exportCsv = () => {
    const header =
      "periode,unit,total_arsip,registrasi_elarch_persen,backlog_alih_media,alih_media_selesai,permintaan_dokumen,sla_terpenuhi";
    const body = periodRows.map((row) =>
      [
        row.period,
        `"${row.unit.replace(/"/g, '""')}"`,
        row.totalArchives,
        row.registrationRate,
        row.backlog,
        row.mediaCompleted,
        row.requests,
        row.slaMet,
      ].join(","),
    );
    const blob = new Blob([[header, ...body].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `monitoring-kearsipan-${activePeriod || "data"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const cards = [
    {
      label: "Total Arsip",
      value: numberFormat.format(metrics.total),
      hint: "Arsip tercatat dalam sistem",
      tone: "blue",
      Icon: Archive,
    },
    {
      label: "Registrasi ELARCH",
      value: `${metrics.registration.toFixed(0)}%`,
      hint: "Rata-rata capaian unit",
      tone: "green",
      Icon: ClipboardCheck,
    },
    {
      label: "Backlog Alih Media",
      value: numberFormat.format(metrics.backlog),
      hint: "Arsip menunggu proses",
      tone: "amber",
      Icon: ScanLine,
    },
    {
      label: "SLA Terpenuhi",
      value: `${metrics.sla.toFixed(1).replace(".", ",")}%`,
      hint: "Permintaan dokumen tepat waktu",
      tone: "blue",
      Icon: ShieldCheck,
    },
  ];

  const navItems = [
    { label: "Ringkasan", Icon: Home, href: "#ringkasan" },
    { label: "Registrasi Arsip", Icon: ClipboardCheck, href: "#registrasi" },
    { label: "Alih Media", Icon: ScanLine, href: "#alih-media" },
    { label: "Permintaan Dokumen", Icon: FileSearch, href: "#detail" },
    { label: "Laporan", Icon: BarChart3, href: "#detail" },
  ];

  return (
    <main className="dashboard-shell">
      <aside className={`sidebar ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span>ϟ</span>
          </div>
          <div>
            <strong>PLN</strong>
            <small>ARCHIVE HUB</small>
          </div>
        </div>
        <nav aria-label="Navigasi dashboard">
          {navItems.map(({ label, Icon, href }, index) => (
            <a
              href={href}
              className={index === 0 ? "active" : ""}
              key={label}
              onClick={() => setMobileNavOpen(false)}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <button className="sidebar-settings" onClick={() => setSettingsOpen(true)}>
          <Settings size={19} aria-hidden="true" />
          Pengaturan Data
        </button>
        <div className="sidebar-foot">
          <ShieldCheck size={23} aria-hidden="true" />
          <div>
            <small>Unit Kearsipan</small>
            <strong>PT PLN (Persero)</strong>
          </div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Buka menu"
            onClick={() => setMobileNavOpen((value) => !value)}
          >
            <Menu size={22} />
          </button>
          <div className="heading-group">
            <span className="eyebrow">OPERATIONAL PERFORMANCE</span>
            <h1>Dashboard Monitoring Kearsipan</h1>
            <p>Data diperbarui {formatTime(lastUpdated)}</p>
          </div>
          <div className="header-actions">
            <button className="source-chip" onClick={() => setSettingsOpen(true)}>
              <Github size={26} aria-hidden="true" />
              <span>
                <strong>
                  <i className={loadState === "ready" ? "online" : "offline"} />
                  {loadState === "ready" ? "Tersinkron" : "Perlu perhatian"}
                </strong>
                <small>{getSourceLabel(source)}</small>
              </span>
            </button>
            <button
              className="primary-button"
              onClick={() => void loadData(source)}
              disabled={loadState === "loading"}
            >
              <RefreshCw
                size={19}
                className={loadState === "loading" ? "spin" : ""}
                aria-hidden="true"
              />
              {loadState === "loading" ? "Memuat..." : "Perbarui Data"}
            </button>
          </div>
        </header>

        <div className="content" id="ringkasan">
          {loadState === "error" && (
            <div className="alert" role="alert">
              <CircleAlert size={18} />
              <span>
                <strong>Sinkronisasi belum berhasil.</strong> {error}
              </span>
              <button onClick={() => setSettingsOpen(true)}>Periksa sumber</button>
            </div>
          )}

          <div className="filter-bar" aria-label="Filter dashboard">
            <div>
              <SlidersHorizontal size={17} aria-hidden="true" />
              <span>Tampilan data</span>
            </div>
            <label>
              <span>Periode</span>
              <select
                aria-label="Periode"
                value={activePeriod}
                onChange={(event) => setSelectedPeriod(event.target.value)}
              >
                {periods.map((period) => (
                  <option key={period} value={period}>
                    {periodLabel(period)}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <label>
              <span>Unit</span>
              <select
                aria-label="Unit"
                value={selectedUnit}
                onChange={(event) => setSelectedUnit(event.target.value)}
              >
                <option>Semua unit</option>
                {units.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
          </div>

          <section className="kpi-grid" aria-label="Indikator kinerja utama">
            {cards.map(({ label, value, hint, tone, Icon }) => (
              <article className={`kpi-card ${tone}`} key={label}>
                <div className="kpi-icon">
                  <Icon size={27} aria-hidden="true" />
                </div>
                <div className="kpi-body">
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>{hint}</small>
                </div>
                <div className="mini-trend" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </article>
            ))}
          </section>

          <section className="dashboard-grid">
            <article className="panel trend-panel" id="alih-media">
              <div className="panel-head">
                <div>
                  <span className="section-kicker">PERKEMBANGAN DATA</span>
                  <h2>Tren Data Arsip</h2>
                </div>
                <span className="period-badge">{periods.length} periode</span>
              </div>
              <TrendChart data={trendData} />
            </article>

            <article className="panel progress-panel" id="registrasi">
              <div className="panel-head">
                <div>
                  <span className="section-kicker">CAPAIAN TERKINI</span>
                  <h2>Progress per Unit</h2>
                </div>
                <span className="unit-count">{periodRows.length} unit</span>
              </div>
              <div className="progress-list">
                {periodRows
                  .slice()
                  .sort((a, b) => b.registrationRate - a.registrationRate)
                  .map((row) => (
                    <div className="progress-row" key={row.unit}>
                      <div>
                        <span>{row.unit}</span>
                        <strong>{row.registrationRate}%</strong>
                      </div>
                      <div className="progress-track">
                        <i style={{ width: `${Math.min(row.registrationRate, 100)}%` }} />
                      </div>
                    </div>
                  ))}
              </div>
            </article>
          </section>

          <section className="panel detail-panel" id="detail">
            <div className="panel-head detail-heading">
              <div>
                <span className="section-kicker">RINCIAN OPERASIONAL</span>
                <h2>Kinerja Unit Kearsipan</h2>
                <p>Rekapitulasi otomatis dari spreadsheet periode terpilih.</p>
              </div>
              <button className="secondary-button" onClick={exportCsv}>
                <FileDown size={17} aria-hidden="true" /> Unduh data
              </button>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Unit</th>
                    <th>Total arsip</th>
                    <th>Registrasi</th>
                    <th>Backlog</th>
                    <th>Alih media</th>
                    <th>SLA</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {periodRows.map((row) => {
                    const sla = row.requests ? (row.slaMet / row.requests) * 100 : 0;
                    const status =
                      row.registrationRate >= 95
                        ? "Sangat Baik"
                        : row.registrationRate >= 90
                          ? "Baik"
                          : "Perlu Akselerasi";
                    return (
                      <tr key={row.unit}>
                        <td><strong>{row.unit}</strong></td>
                        <td>{numberFormat.format(row.totalArchives)}</td>
                        <td>{row.registrationRate}%</td>
                        <td>{numberFormat.format(row.backlog)}</td>
                        <td>{numberFormat.format(row.mediaCompleted)}</td>
                        <td>{sla.toFixed(0)}%</td>
                        <td>
                          <span className={`status status-${status.toLowerCase().replaceAll(" ", "-")}`}>
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="data-note">
            <Database size={17} aria-hidden="true" />
            <span>
              Sumber data: spreadsheet CSV pada repository GitHub. Dashboard
              memeriksa pembaruan otomatis setiap 5 menit.
            </span>
            <button onClick={() => setSettingsOpen(true)}>Kelola sumber</button>
          </footer>
        </div>
      </section>

      {settingsOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setSettingsOpen(false)}>
          <section
            className="settings-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div className="modal-icon"><Github size={25} /></div>
              <div>
                <span className="section-kicker">SUMBER DATA</span>
                <h2 id="settings-title">Hubungkan spreadsheet GitHub</h2>
              </div>
              <button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Tutup pengaturan">
                <X size={20} />
              </button>
            </div>
            <p className="modal-copy">
              Masukkan tautan file <strong>.csv</strong> dari repository GitHub
              publik. Tautan halaman <em>github.com/.../blob/...</em> akan
              diubah otomatis menjadi tautan raw.
            </p>
            <label className="source-field">
              <span>URL spreadsheet di GitHub</span>
              <input
                value={sourceDraft}
                onChange={(event) => setSourceDraft(event.target.value)}
                placeholder="https://github.com/organisasi/repository/blob/main/data/monitoring.csv"
              />
            </label>
            <div className="schema-box">
              <strong>Kolom wajib dalam spreadsheet</strong>
              <code>periode · unit · total_arsip · registrasi_elarch_persen · backlog_alih_media · alih_media_selesai · permintaan_dokumen · sla_terpenuhi</code>
            </div>
            <div className="upload-row">
              <div>
                <strong>Uji file dari perangkat</strong>
                <small>File hanya dibaca di browser dan tidak diunggah.</small>
              </div>
              <label className="upload-button">
                <Upload size={17} /> Pilih CSV
                <input type="file" accept=".csv,text/csv" onChange={handleUpload} />
              </label>
            </div>
            <div className="modal-actions">
              <button
                className="text-button"
                onClick={() => {
                  setSourceDraft("");
                  setSource(DEFAULT_SOURCE);
                  window.localStorage.setItem(SOURCE_KEY, DEFAULT_SOURCE);
                  void loadData(DEFAULT_SOURCE);
                }}
              >
                Gunakan data contoh
              </button>
              <button className="primary-button" onClick={() => void applySource()}>
                <CheckCircle2 size={18} /> Simpan & sinkronkan
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
