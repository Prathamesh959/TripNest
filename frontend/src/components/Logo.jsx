import { Link } from "react-router";

export default function Logo({ reloadDocument = false }) {
  return (
    <Link to="/listings" reloadDocument={reloadDocument} className="text-2xl font-extrabold tracking-tight text-dark">
      Trip<span className="text-primary">Nest</span>
    </Link>
  );
}
