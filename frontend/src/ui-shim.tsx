import React, { createContext, useContext, useState } from "react";
import * as Lucide from "lucide-react";

// --- Toast ---
type ToastItem = { id: number; msg: string; tone?: string };
const ToastCtx = createContext<(msg: string, tone?: string) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = (msg: string, tone = "info") => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, msg, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3200);
  };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="ui-toast-stack">
        {items.map((t) => (
          <div key={t.id} className={`ui-toast ${t.tone || ""}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const push = useContext(ToastCtx);
  const fn: any = (arg: any) => {
    if (typeof arg === "string") push(arg);
    else if (arg?.title || arg?.message || arg?.description)
      push(
        arg.title || arg.message || arg.description,
        arg.tone || arg.variant,
      );
  };
  fn.show = fn;
  fn.success = (m: string) => push(m, "success");
  fn.error = (m: string) => push(m, "error");
  fn.info = (m: string) => push(m, "info");
  fn.warning = (m: string) => push(m, "warning");
  return fn;
}

// --- Icons ---
const ICON_MAP: Record<string, any> = {
  home: Lucide.Home,
  target: Lucide.Target,
  colour: Lucide.Palette,
  color: Lucide.Palette,
  grid: Lucide.LayoutGrid,
  brush: Lucide.Paintbrush,
  calendar: Lucide.Calendar,
  automation: Lucide.Zap,
  "chart-line": Lucide.TrendingUp,
  link: Lucide.Link2,
  announcement: Lucide.Megaphone,
  plus: Lucide.Plus,
  add: Lucide.Plus,
  check: Lucide.Check,
  close: Lucide.X,
  x: Lucide.X,
  trash: Lucide.Trash2,
  delete: Lucide.Trash2,
  edit: Lucide.Pencil,
  pencil: Lucide.Pencil,
  sparkle: Lucide.Sparkles,
  sparkles: Lucide.Sparkles,
  refresh: Lucide.RefreshCw,
  upload: Lucide.Upload,
  download: Lucide.Download,
  search: Lucide.Search,
  copy: Lucide.Copy,
  send: Lucide.Send,
  clock: Lucide.Clock,
  eye: Lucide.Eye,
  heart: Lucide.Heart,
  comment: Lucide.MessageCircle,
  message: Lucide.MessageSquare,
  "arrow-right": Lucide.ArrowRight,
  "arrow-left": Lucide.ArrowLeft,
  "chevron-right": Lucide.ChevronRight,
  "chevron-left": Lucide.ChevronLeft,
  "chevron-down": Lucide.ChevronDown,
  info: Lucide.Info,
  warning: Lucide.AlertTriangle,
  alert: Lucide.AlertCircle,
  image: Lucide.Image,
  video: Lucide.Video,
  file: Lucide.FileText,
  settings: Lucide.Settings,
  star: Lucide.Star,
  external: Lucide.ExternalLink,
};

const ICON_SIZES: Record<string, number> = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
};

export function Icon({
  name = "sparkles",
  size = 16,
  className = "",
  style,
}: any) {
  const Comp = ICON_MAP[String(name).toLowerCase()] || Lucide.CircleDot;
  const px = typeof size === "number" ? size : (ICON_SIZES[String(size)] ?? 16);
  return (
    <Comp
      size={px}
      className={className}
      style={{ flexShrink: 0, width: px, height: px, ...style }}
    />
  );
}
// --- Layout & Typography ---
export function Flex({
  children,
  direction = "row",
  gap = 8,
  align = "center",
  justify = "flex-start",
  wrap,
  style,
  className = "",
  ...rest
}: any) {
  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexDirection: direction === "col" ? "column" : direction,
        gap: typeof gap === "number" ? `${gap}px` : gap,
        alignItems: align,
        justifyContent: justify,
        flexWrap: wrap === true ? "wrap" : wrap || "nowrap",
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}

export function Spacer({ size }: any) {
  return (
    <div
      style={size ? { width: size, height: size, flexShrink: 0 } : { flex: 1 }}
    />
  );
}

export function Heading({
  children,
  level = 2,
  size,
  as,
  style,
  className = "",
}: any) {
  const Tag = (as || `h${Math.min(6, Math.max(1, level))}`) as any;
  const fontSize =
    size === "xl" ? 24 : size === "lg" ? 20 : size === "sm" ? 14 : 17;
  return (
    <Tag
      className={className}
      style={{ margin: 0, fontWeight: 700, fontSize, ...style }}
    >
      {children}
    </Tag>
  );
}

export function Text({
  children,
  muted,
  tone,
  size,
  weight,
  as = "span",
  style,
  className = "",
}: any) {
  const Tag = as as any;
  const color =
    muted || tone === "muted"
      ? "#64748b"
      : tone === "danger"
        ? "#dc2626"
        : tone === "success"
          ? "#16a34a"
          : undefined;
  const fontSize =
    size === "xs" ? 11.5 : size === "sm" ? 13 : size === "lg" ? 16 : 14;
  return (
    <Tag
      className={className}
      style={{ color, fontSize, fontWeight: weight, ...style }}
    >
      {children}
    </Tag>
  );
}

export function Card({
  children,
  className = "",
  style,
  onClick,
  selected,
}: any) {
  return (
    <div
      className={`ui-card ${className}`}
      style={{
        cursor: onClick ? "pointer" : undefined,
        borderColor: selected ? "#2563eb" : undefined,
        boxShadow: selected ? "0 0 0 2px rgba(37, 99, 235, 0.15)" : undefined,
        ...style,
      }}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

Card.Header = function CardHeader({ children, className = "", style }: any) {
  return (
    <div
      className={className}
      style={{
        paddingBottom: 10,
        marginBottom: 12,
        borderBottom: "1px solid #e2e8f0",
        fontWeight: 600,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

Card.Body = function CardBody({ children, className = "", style }: any) {
  return (
    <div className={className} style={style}>
      {children}
    </div>
  );
};

Card.Footer = function CardFooter({ children, className = "", style }: any) {
  return (
    <div
      className={className}
      style={{
        paddingTop: 10,
        marginTop: 12,
        borderTop: "1px solid #e2e8f0",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
// --- Buttons & Badges ---
export function Button({
  children,
  variant = "secondary",
  tone,
  size,
  loading,
  disabled,
  icon,
  leftIcon,
  onClick,
  type = "button",
  className = "",
  style,
}: any) {
  const v =
    tone === "danger" || variant === "danger"
      ? "danger"
      : variant === "primary" || variant === "solid"
        ? "primary"
        : variant === "ghost" || variant === "link"
          ? "ghost"
          : "";
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`ui-btn ${v} ${size === "sm" ? "sm" : ""} ${className}`}
      style={style}
    >
      {loading && <Spinner size={14} />}
      {(icon || leftIcon) && !loading && (
        <Icon name={icon || leftIcon} size={15} />
      )}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  title,
  onClick,
  disabled,
  variant = "ghost",
  size = "sm",
  className = "",
  style,
}: any) {
  return (
    <button
      type="button"
      title={title || label}
      aria-label={label || title}
      disabled={disabled}
      onClick={onClick}
      className={`ui-btn ${variant} ${size} ${className}`}
      style={{ padding: 6, ...style }}
    >
      <Icon name={icon} size={15} />
    </button>
  );
}

export function ButtonGroup({ children, style }: any) {
  return (
    <div style={{ display: "inline-flex", gap: 6, ...style }}>{children}</div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  variant,
  className = "",
  style,
}: any) {
  return (
    <span
      className={`ui-badge ${tone || variant || ""} ${className}`}
      style={style}
    >
      {children}
    </span>
  );
}

export function Chip({
  children,
  label,
  active,
  selected,
  onClick,
  onRemove,
  className = "",
  style,
}: any) {
  const isSelected = active || selected;
  return (
    <span
      onClick={onClick}
      className={`ui-chip ${className}`}
      style={{
        cursor: onClick ? "pointer" : undefined,
        background: isSelected ? "#dbeafe" : undefined,
        color: isSelected ? "#1d4ed8" : undefined,
        borderColor: isSelected ? "#93c5fd" : undefined,
        ...style,
      }}
    >
      {label ?? children}
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          style={{
            border: "none",
            background: "none",
            cursor: "pointer",
            padding: 0,
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </span>
  );
}

export function Tooltip({ children, content, label }: any) {
  return (
    <span title={typeof content === "string" ? content : label}>
      {children}
    </span>
  );
}

// --- Form Controls ---
export function FormField({
  label,
  hint,
  helper,
  error,
  required,
  children,
  style,
}: any) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, ...style }}>
      {label && (
        <label style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
          {label}
          {required ? " *" : ""}
        </label>
      )}
      {children}
      {(hint || helper) && !error && (
        <span style={{ fontSize: 12, color: "#64748b" }}>{hint || helper}</span>
      )}
      {error && <span style={{ fontSize: 12, color: "#dc2626" }}>{error}</span>}
    </div>
  );
}

const fireChange = (onChange: any, val: any, e: any) => {
  if (!onChange) return;
  try {
    // Support both (value: string) => void and (e: ChangeEvent) => void
    onChange.length >= 1 ? onChange(val, e) : onChange(val);
  } catch {
    onChange(e);
  }
};

export function TextInput({
  value = "",
  onChange,
  onChangeValue,
  placeholder,
  type = "text",
  disabled,
  onKeyDown,
  style,
  className = "",
}: any) {
  return (
    <input
      type={type}
      value={value ?? ""}
      disabled={disabled}
      placeholder={placeholder}
      onKeyDown={onKeyDown}
      onChange={(e) => {
        if (onChangeValue) onChangeValue(e.target.value);
        else fireChange(onChange, e.target.value, e);
      }}
      className={`ui-input ${className}`}
      style={style}
    />
  );
}

export function TextArea({
  value = "",
  onChange,
  onChangeValue,
  placeholder,
  rows = 3,
  disabled,
  style,
  className = "",
}: any) {
  return (
    <textarea
      value={value ?? ""}
      rows={rows}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => {
        if (onChangeValue) onChangeValue(e.target.value);
        else fireChange(onChange, e.target.value, e);
      }}
      className={`ui-textarea ${className}`}
      style={style}
    />
  );
}

export function Select({
  value = "",
  onChange,
  options = [],
  placeholder,
  disabled,
  style,
  className = "",
}: any) {
  return (
    <select
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => fireChange(onChange, e.target.value, e)}
      className={`ui-select ${className}`}
      style={style}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt: any) => {
        const val = typeof opt === "string" ? opt : opt.value;
        const lbl = typeof opt === "string" ? opt : opt.label;
        return (
          <option key={val} value={val}>
            {lbl}
          </option>
        );
      })}
    </select>
  );
}

export function Switch({ checked, value, onChange, label, disabled }: any) {
  const isOn = Boolean(checked ?? value);
  return (
    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        cursor: disabled ? "not-allowed" : "pointer",
        fontSize: 13.5,
      }}
    >
      <input
        type="checkbox"
        checked={isOn}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked, e)}
      />
      {label && <span>{label}</span>}
    </label>
  );
}

export function CheckboxGroup({ options = [], value = [], onChange }: any) {
  const toggle = (val: string) => {
    const next = value.includes(val)
      ? value.filter((v: string) => v !== val)
      : [...value, val];
    onChange?.(next);
  };
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      {options.map((opt: any) => {
        const val = typeof opt === "string" ? opt : opt.value;
        const lbl = typeof opt === "string" ? opt : opt.label;
        return (
          <label
            key={val}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={value.includes(val)}
              onChange={() => toggle(val)}
            />
            <span>{lbl}</span>
          </label>
        );
      })}
    </div>
  );
}

export function SegmentedControl({ options = [], value, onChange }: any) {
  return (
    <div
      style={{
        display: "inline-flex",
        background: "#f1f5f9",
        padding: 3,
        borderRadius: 8,
        gap: 2,
      }}
    >
      {options.map((opt: any) => {
        const val =
          typeof opt === "string" || typeof opt === "number" ? opt : opt.value;
        const lbl =
          typeof opt === "string" || typeof opt === "number" ? opt : opt.label;
        const active = value === val;
        return (
          <button
            key={String(val)}
            type="button"
            onClick={() => onChange?.(val)}
            style={{
              border: "none",
              padding: "5px 11px",
              borderRadius: 6,
              fontSize: 13,
              fontWeight: active ? 600 : 500,
              background: active ? "#fff" : "transparent",
              color: active ? "#0f172a" : "#64748b",
              boxShadow: active ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              cursor: "pointer",
            }}
          >
            {lbl}
          </button>
        );
      })}
    </div>
  );
}

export function ColourField({ label, value = "#1E293B", onChange }: any) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <input
        type="color"
        value={value || "#1E293B"}
        onChange={(e) => onChange?.(e.target.value)}
        style={{
          width: 34,
          height: 34,
          border: "none",
          background: "none",
          cursor: "pointer",
        }}
      />
      <TextInput
        value={value || ""}
        onChange={(v: string) => onChange?.(v)}
        style={{ width: 110 }}
      />
      {label && (
        <span style={{ fontSize: 12.5, color: "#64748b" }}>{label}</span>
      )}
    </div>
  );
}

export function TagInput({
  value = [],
  onChange,
  placeholder = "Add item & press Enter",
}: any) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!value.includes(clean)) onChange?.([...value, clean]);
    setDraft("");
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {value.map((tag: string) => (
          <Chip
            key={tag}
            label={tag}
            onRemove={() => onChange?.(value.filter((t: string) => t !== tag))}
          />
        ))}
      </div>
      <TextInput
        value={draft}
        placeholder={placeholder}
        onChange={(v: string) => setDraft(v)}
        onKeyDown={(e: any) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
      />
    </div>
  );
}

export function UploadZone({
  onFile,
  onUpload,
  onChange,
  label = "Click to upload file",
  accept = "image/*",
}: any) {
  return (
    <label
      style={{
        display: "block",
        border: "1.5px dashed #cbd5e1",
        borderRadius: 10,
        padding: 16,
        textAlign: "center",
        cursor: "pointer",
        fontSize: 13,
        color: "#64748b",
      }}
    >
      <input
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          onFile?.(f);
          onUpload?.(f);
          onChange?.(f);
        }}
      />
      {label}
    </label>
  );
}

export function InlineEdit({ value = "", onChange, onSave, placeholder }: any) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing) {
    return (
      <span
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        style={{ cursor: "pointer", borderBottom: "1px dashed #cbd5e1" }}
      >
        {value || placeholder || "Click to edit"}
      </span>
    );
  }
  const commit = () => {
    setEditing(false);
    onChange?.(draft);
    onSave?.(draft);
  };
  return (
    <input
      autoFocus
      className="ui-input"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
      style={{ width: "auto", minWidth: 140, padding: "3px 7px" }}
    />
  );
}

// --- Feedback, Overlays, Tabs & Data Viz ---
export function Alert({ children, title, tone = "info", style }: any) {
  const bg =
    tone === "danger" || tone === "error"
      ? "#fef2f2"
      : tone === "warning"
        ? "#fffbeb"
        : tone === "success"
          ? "#f0fdf4"
          : "#eff6ff";
  const border =
    tone === "danger" || tone === "error"
      ? "#fecaca"
      : tone === "warning"
        ? "#fde68a"
        : tone === "success"
          ? "#bbf7d0"
          : "#bfdbfe";
  return (
    <div
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 8,
        padding: "10px 14px",
        fontSize: 13.5,
        ...style,
      }}
    >
      {title && <div style={{ fontWeight: 600, marginBottom: 2 }}>{title}</div>}
      {children}
    </div>
  );
}

const SPINNER_SIZES: Record<string, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 28,
  xl: 36,
};

export function Spinner({ size = 18 }: any) {
  const px =
    typeof size === "number" ? size : (SPINNER_SIZES[String(size)] ?? 18);
  return (
    <Lucide.Loader2
      size={px}
      style={{
        width: px,
        height: px,
        flexShrink: 0,
        animation: "as-spin 1s linear infinite",
      }}
    />
  );
}

export function ProgressBar({ value = 0, max = 100 }: any) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      style={{
        width: "100%",
        height: 8,
        background: "#e2e8f0",
        borderRadius: 999,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: "100%",
          background: "#2563eb",
          transition: "width 0.25s",
        }}
      />
    </div>
  );
}

export function ProgressCircle({ value = 0, size = 64, label }: any) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        border: "5px solid #dbeafe",
        borderTopColor: "#2563eb",
        display: "grid",
        placeItems: "center",
        fontWeight: 700,
        fontSize: 15,
      }}
    >
      {label ?? `${Math.round(value)}`}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  body,
  action,
  icon = "sparkles",
}: any) {
  return (
    <div
      className="ui-card"
      style={{
        textAlign: "center",
        padding: 36,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
      }}
    >
      <Icon name={icon} size={28} style={{ color: "#94a3b8" }} />
      {title && <div style={{ fontWeight: 600, fontSize: 15 }}>{title}</div>}
      {(description || body) && (
        <div style={{ fontSize: 13.5, color: "#64748b", maxWidth: 420 }}>
          {description || body}
        </div>
      )}
      {action}
    </div>
  );
}

export function Tabs({ items, tabs, value, active, onChange, children }: any) {
  const list = items || tabs || [];
  const current = value ?? active;
  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: 6,
          borderBottom: "1px solid #e2e8f0",
          marginBottom: 14,
        }}
      >
        {list.map((t: any) => {
          const id = t.id ?? t.value ?? t.key;
          const isAct = current === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange?.(id)}
              style={{
                border: "none",
                borderBottom: isAct
                  ? "2px solid #2563eb"
                  : "2px solid transparent",
                background: "none",
                padding: "8px 12px",
                fontWeight: isAct ? 600 : 500,
                color: isAct ? "#2563eb" : "#64748b",
                cursor: "pointer",
                fontSize: 13.5,
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}

export function Modal({
  open,
  isOpen,
  show,
  onClose,
  onCancel,
  title,
  description,
  body,
  children,
  footer,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  tone,
}: any) {
  const visible = Boolean(open ?? isOpen ?? show);
  if (!visible) return null;

  const close = onClose || onCancel;

  return (
    <div className="ui-modal-backdrop" onClick={close}>
      <div className="ui-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 16 }}>{title}</div>
          {close && <IconButton icon="x" onClick={close} />}
        </div>
        {(description || body) && (
          <div style={{ fontSize: 14, color: "#475569", marginBottom: 12 }}>
            {description || body}
          </div>
        )}
        {children}
        {(footer || onConfirm) && (
          <div
            style={{
              marginTop: 16,
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
            }}
          >
            {footer || (
              <>
                {close && <Button onClick={close}>{cancelLabel}</Button>}
                {onConfirm && (
                  <Button
                    variant={tone === "danger" ? "danger" : "primary"}
                    onClick={() => {
                      onConfirm();
                      close?.();
                    }}
                  >
                    {confirmLabel || "Confirm"}
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const Dialog = Modal;

export function Stat({ label, value, delta, note }: any) {
  const deltaText =
    delta && typeof delta === "object"
      ? `${delta.direction === "down" ? "↓" : delta.direction === "up" ? "↑" : ""} ${delta.value ?? ""}`.trim()
      : delta;
  const deltaColor =
    delta && typeof delta === "object" && delta.direction === "down"
      ? "#dc2626"
      : "#16a34a";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: 12, color: "#64748b" }}>{label}</span>
      <span style={{ fontSize: 22, fontWeight: 700 }}>{value}</span>
      {(deltaText || note) && (
        <span
          style={{ fontSize: 12, color: deltaText ? deltaColor : "#64748b" }}
        >
          {deltaText || note}
        </span>
      )}
    </div>
  );
}

export function StatGroup({ children }: any) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        gap: 14,
      }}
    >
      {children}
    </div>
  );
}

export function MetricCard({ label, title, value, delta, note }: any) {
  return (
    <Card>
      <Stat label={label || title} value={value} delta={delta} note={note} />
    </Card>
  );
}

export function BarChart({ data = [], height = 140 }: any) {
  const max = Math.max(
    1,
    ...data.map((d: any) => Number(d.value ?? d.engagement ?? d.share ?? 0)),
  );
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: 10,
        height,
        paddingTop: 10,
      }}
    >
      {data.map((d: any, i: number) => {
        const val = Number(d.value ?? d.engagement ?? d.share ?? 0);
        return (
          <div
            key={i}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
              height: "100%",
              justifyContent: "flex-end",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 40,
                height: `${Math.max(8, (val / max) * 100)}%`,
                background: "#2563eb",
                borderRadius: "6px 6px 0 0",
              }}
            />
            <span style={{ fontSize: 11, color: "#64748b" }}>
              {d.label ?? d.format ?? d.name ?? i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const AreaChart = BarChart;
export function Sparkline({ data = [] }: any) {
  return (
    <div style={{ fontSize: 12, color: "#16a34a" }}>
      ↗ {data.length ? `${data[data.length - 1]}` : ""}
    </div>
  );
}
export function DatePicker({
  value = "",
  onChange,
  onChangeValue,
  min,
  max,
  disabled,
  style,
  className = "",
}: any) {
  return (
    <input
      type="date"
      value={value ?? ""}
      min={min}
      max={max}
      disabled={disabled}
      onChange={(e) => {
        if (onChangeValue) onChangeValue(e.target.value);
        else fireChange(onChange, e.target.value, e);
      }}
      className={`ui-input ${className}`}
      style={style}
    />
  );
}

export function TimePicker({
  value = "",
  onChange,
  onChangeValue,
  disabled,
  style,
  className = "",
}: any) {
  return (
    <input
      type="time"
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => {
        if (onChangeValue) onChangeValue(e.target.value);
        else fireChange(onChange, e.target.value, e);
      }}
      className={`ui-input ${className}`}
      style={style}
    />
  );
}

export function LinkButton({
  children,
  onClick,
  href,
  icon,
  disabled,
  className = "",
  style,
}: any) {
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={className}
        style={{
          color: "#2563eb",
          fontSize: 13.5,
          fontWeight: 500,
          textDecoration: "none",
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          ...style,
        }}
      >
        {icon && <Icon name={icon} size={14} />}
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={className}
      style={{
        background: "none",
        border: "none",
        padding: 0,
        color: "#2563eb",
        fontSize: 13.5,
        fontWeight: 500,
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        ...style,
      }}
    >
      {icon && <Icon name={icon} size={14} />}
      {children}
    </button>
  );
}

export function InlineList({
  items = [],
  value,
  onChange,
  placeholder = "Add item...",
  addLabel = "Add",
}: any) {
  const list: string[] = value ?? items ?? [];
  const [draft, setDraft] = useState("");
  const add = () => {
    const clean = draft.trim();
    if (!clean) return;
    onChange?.([...list, clean]);
    setDraft("");
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {list.map((item, i) => (
        <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <TextInput
            value={item}
            onChange={(val: string) =>
              onChange?.(list.map((x, idx) => (idx === i ? val : x)))
            }
          />
          <IconButton
            icon="x"
            onClick={() => onChange?.(list.filter((_, idx) => idx !== i))}
          />
        </div>
      ))}
      <div style={{ display: "flex", gap: 6 }}>
        <TextInput
          value={draft}
          placeholder={placeholder}
          onChange={(v: string) => setDraft(v)}
          onKeyDown={(e: any) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button size="sm" onClick={add}>
          {addLabel}
        </Button>
      </div>
    </div>
  );
}

export function InfoTip({ text, content, label, children }: any) {
  const tip =
    typeof text === "string"
      ? text
      : typeof content === "string"
        ? content
        : label || "";
  return (
    <span
      title={tip}
      style={{
        display: "inline-flex",
        alignItems: "center",
        color: "#64748b",
        cursor: "help",
      }}
    >
      {children || <Icon name="info" size={14} />}
    </span>
  );
}
