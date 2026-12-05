import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Loader2, PhoneCall, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";
import {
  PublicLeads,
  PublicProducts,
  apiClient,
  extractApiErrorMessage,
} from "../../ApiConfig";
import { EmptyState } from "../Common/EmptyState";
import { getCapturedLeadSource } from "../Common/helpers";
import "./Enquiry.css";

const enquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name (at least 2 characters)")
    .max(120, "Name is too long"),
  mobile: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        const tenDigit =
          digits.length === 10
            ? digits
            : digits.length === 12 && digits.startsWith("91")
              ? digits.slice(2)
              : digits.length === 11 && digits.startsWith("0")
                ? digits.slice(1)
                : "";
        return /^[6-9]\d{9}$/.test(tenDigit);
      },
      { message: "Enter a valid 10-digit Indian mobile number (starting with 6–9)" }
    ),
  consent: z.boolean().refine((val) => val === true, {
    message: "Please agree to share your contact details for enquiry follow-up",
  }),
});

export function Enquiry() {
  const { productSlug } = useParams();
  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [productError, setProductError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submittedResult, setSubmittedResult] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      mobile: "",
      consent: false,
    },
  });

  useEffect(() => {
    if (!productSlug) return;
    let active = true;
    setLoadingProduct(true);
    setProductError("");

    apiClient
      .get(`${PublicProducts}/${encodeURIComponent(productSlug)}`)
      .then((res) => {
        if (active) setProduct(res.data.data.product);
      })
      .catch(() => {
        if (active) setProductError("The selected product could not be found.");
      })
      .finally(() => {
        if (active) setLoadingProduct(false);
      });

    return () => {
      active = false;
    };
  }, [productSlug]);

  const onSubmit = async (values) => {
    if (!product) return;
    setSubmitError("");
    const { source } = getCapturedLeadSource();

    try {
      const res = await apiClient.post(PublicLeads, {
        name: values.name,
        mobile: values.mobile,
        productId: product._id,
        productSlug: product.slug,
        consent: values.consent,
        source,
      });
      setSubmittedResult(res.data.data);
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, "Unable to submit enquiry. Please try again."));
    }
  };

  if (loadingProduct) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-sky-700" />
        <p className="mt-3 text-sm text-slate-600">Loading product enquiry details...</p>
      </div>
    );
  }

  if (productError || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          title="Product Not Found"
          description={productError || "Please choose a product from our catalogue first."}
          action={
            <Link
              to="/products"
              className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Explore Products
            </Link>
          }
        />
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Thank You, {submittedResult.customerName}!
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Your enquiry for{" "}
            <span className="font-bold text-slate-900">{submittedResult.productName}</span> (
            {submittedResult.categoryName}) has been received.
          </p>
          <div className="mt-6 rounded-2xl border border-sky-100 bg-sky-50 p-4 text-left text-sm text-sky-950">
            <p className="font-semibold">What happens next?</p>
            <p className="mt-1 text-slate-700">
              Your name and mobile number have been securely shared with our business team for
              enquiry follow-up. Our product specialist will contact you shortly to discuss source
              water suitability, sizing, and pricing.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={`/products/${product.slug}`}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Product
            </Link>
            <Link
              to="/products"
              className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
            >
              Browse More Products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        to={`/products/${product.slug}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {product.name}
      </Link>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
        <div className="ws-enquiry-header px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-200 uppercase">
            <PhoneCall className="h-4 w-4" />
            Product Enquiry
          </div>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            I&apos;m Interested in {product.name}
          </h1>
          <p className="mt-1.5 text-sm text-sky-100">
            Leave your name and mobile number. Our water specialist will call you back with specs,
            site suitability, and quotation details.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 p-6 sm:p-8">
          {submitError ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {submitError}
            </div>
          ) : null}

          <div>
            <label htmlFor="enquiry-name" className="block text-sm font-bold text-slate-800">
              Full Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="enquiry-name"
              type="text"
              placeholder="e.g. Rahul Kumar"
              {...register("name")}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            {errors.name ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="enquiry-mobile" className="block text-sm font-bold text-slate-800">
              Mobile Number (India) <span className="text-rose-600">*</span>
            </label>
            <div className="mt-1.5 flex overflow-hidden rounded-xl border border-slate-300 focus-within:border-sky-600">
              <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-600">
                +91
              </span>
              <input
                id="enquiry-mobile"
                type="tel"
                inputMode="numeric"
                placeholder="9876543210"
                {...register("mobile")}
                className="w-full px-4 py-3 text-sm text-slate-900 focus:outline-none"
              />
            </div>
            {errors.mobile ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.mobile.message}</p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                {...register("consent")}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <span className="text-xs leading-relaxed text-slate-700">
                I agree that my name and mobile number will be shared with the business for
                responding to my enquiry about <strong>{product.name}</strong> and scheduling
                follow-up consultation.
              </span>
            </label>
            {errors.consent ? (
              <p className="mt-2 text-xs font-medium text-rose-600">{errors.consent.message}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Submitting Enquiry...
              </>
            ) : (
              "Submit Enquiry"
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Your details are private and never displayed publicly.
          </p>
        </form>
      </div>
    </div>
  );
}
