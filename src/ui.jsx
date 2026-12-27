import React, { useEffect, useRef } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
export function Icon({ icon: Icon, label, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon size={17} />
    </button>
  );
}
export function Arrows({ move }) {
  return (
    <div className="line arrows">
      <Icon icon={ChevronLeft} label="Previous" onClick={() => move(-1)} />
      <Icon icon={ChevronRight} label="Next" onClick={() => move(1)} />
    </div>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector("input")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <Icon icon={X} label="Close" onClick={close} />
        </header>
        {children}
      </section>
    </dialog>
  );
}
export function Select({ options, ...rest }) {
  return (
    <select {...rest}>
      {options.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
export function Stats({ values }) {
  return (
    <div className="stats">
      {Object.entries(values).map(([k, v]) => (
        <article key={k}>
          <small>{k}</small>
          <h2>{v}</h2>
        </article>
      ))}
    </div>
  );
}
