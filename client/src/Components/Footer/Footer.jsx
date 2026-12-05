import { Clock, Droplets, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import "./Footer.css";

export function Footer({ content, categories }) {
  const companyName = content?.companyName || "Water Solutions";

  return (
    <footer className="ws-footer border-t border-slate-200 text-sky-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
              <Droplets className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">{companyName}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-sky-200/90">
            {content?.footerText ||
              "Dynamic water treatment product catalogue and customer enquiry platform."}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-wider text-white uppercase">
            Product Categories
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/products" className="text-sky-200 hover:text-white">
                Browse Full Catalogue
              </Link>
            </li>
            {categories.map((cat) => (
              <li key={cat._id}>
                <Link to={`/category/${cat.slug}`} className="text-sky-200 hover:text-white">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold tracking-wider text-white uppercase">Contact Us</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-sky-200">
            {content?.phone ? (
              <li className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <a href={`tel:${content.phone}`} className="hover:text-white">
                  {content.phone}
                </a>
              </li>
            ) : null}
            {content?.email ? (
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <a href={`mailto:${content.email}`} className="hover:text-white">
                  {content.email}
                </a>
              </li>
            ) : null}
            {content?.address ? (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{content.address}</span>
              </li>
            ) : null}
            {content?.businessHours ? (
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{content.businessHours}</span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-sky-300/80">
        &copy; {new Date().getFullYear()} {companyName}. Product Discovery &amp; Enquiry Platform.
      </div>
    </footer>
  );
}
