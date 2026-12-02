import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingBlock: "4rem" }}>
      <h1>Esa página no existe</h1>
      <p className="muted" style={{ marginTop: "1rem" }}>Puede que el nivel no exista o el enlace esté mal escrito.</p>
      <p style={{ marginTop: "1.5rem" }}><Link className="btn" href="/levels">Ir al mapa de niveles</Link></p>
    </div>
  );
}
