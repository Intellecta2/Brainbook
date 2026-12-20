import React, { useContext, useEffect, useRef, createContext } from "react";
import {
  BookOpen,
  Brush,
  Orbit,
  Footprints,
  Wallet,
  Clapperboard,
  MapPin,
  Landmark,
  Hammer,
  Users,
  Leaf,
  Shapes,
  Mic,
  Globe,
  Heart,
  GraduationCap,
  Laptop,
  Briefcase,
  Sprout,
  Languages,
  X,
  ArrowRight,
} from "lucide-react";
import { categories, cover } from "./model";
export const Context = createContext(null);
export const useApp = () => useContext(Context);
export const symbols = [
  BookOpen,
  Brush,
  Orbit,
  Footprints,
  Wallet,
  Clapperboard,
  MapPin,
  Landmark,
  Hammer,
  Users,
  Leaf,
  Shapes,
  Mic,
  Globe,
  Heart,
  GraduationCap,
  Laptop,
  Briefcase,
  Sprout,
  Languages,
];
export function Badge({ cat }) {
  const i = categories.indexOf(cat),
    Icon = symbols[i] || Shapes;
  return (
    <span className={"tag color" + i}>
      <Icon size={14} />
      {cat}
    </span>
  );
}
export function Avatar({ id = -1, name, size = 40 }) {
  const position = (id % 3) * 50 + "% " + Math.floor(id / 3) * 50 + "%";
  return (
    <span
      aria-hidden="true"
      className={"avatar " + (id >= 0 ? "portrait" : "")}
      style={{ width: size, height: size, backgroundPosition: position }}
    >
      {id < 0 ? name?.trim()[0]?.toUpperCase() || "B" : null}
    </span>
  );
}
export function IconBtn({ icon: Icon, label, size = 20, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      {...rest}
    >
      <Icon size={size} />
    </button>
  );
}
export function Modal({ title, children }) {
  const { close, message } = useApp();
  const dialog = useRef();
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="modalTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section>
        <div className="line">
          <h2 id="modalTitle">{title}</h2>
          <IconBtn label="Close" icon={X} onClick={close} />
        </div>
        {children}
        {message && (
          <div className="inlineNotice" role="status">
            {message}
          </div>
        )}
      </section>
    </dialog>
  );
}
export function Empty({ title, text, action, onClick }) {
  return (
    <div className="empty panel">
      <h3>{title}</h3>
      <p>{text}</p>
      {action && (
        <button className="link" onClick={onClick}>
          {action}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
export function Title({ children, action, onClick }) {
  return (
    <div className="line">
      <h3>{children}</h3>
      {action && (
        <button className="link" onClick={onClick}>
          {action}
        </button>
      )}
    </div>
  );
}
export function Category({ value, onChange, all = false }) {
  return (
    <select
      aria-label="Category"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {all && <option>All</option>}
      {categories.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}
export function Thumbnail({ cat }) {
  return <img src={cover(cat)} className="thumb" alt="" />;
}
export function Confirm({ label, onConfirm, children }) {
  const { close, message } = useApp();
  return (
    <Modal title={label}>
      <p>{children}</p>
      <div className="actions">
        <button className="secondary" onClick={close}>
          Cancel
        </button>
        <button className="primary danger" onClick={onConfirm}>
          Confirm
        </button>
      </div>
    </Modal>
  );
}
