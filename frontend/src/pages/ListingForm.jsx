import { useEffect, useState } from "react";
import { useLoaderData, useParams } from "react-router";
import { ImagePlus } from "lucide-react";
import Layout from "../components/Layout";
import { useSession } from "../auth/Auth";
import useListingMutation from "../hooks/useListingMutation";
import { FormError } from "../components/Feedback";
import ErrorPage from "./ErrorPage";
import categories from "../../../shared/listingCategories.json";

const fieldClass = "w-full rounded-lg border border-divider bg-white px-4 py-3 text-base font-normal placeholder:text-secondary focus:border-primary focus:ring-2 focus:ring-primary focus:outline-none";

function Field({ name, label, value, placeholder }) {
  const props = {
    id: name, name: `listing[${name}]`, defaultValue: value, placeholder, required: true,
  };
  return (
    <label className="block text-sm font-semibold">
      <span className="mb-2 block">{label}</span>
      {name === "description" ? (
        <textarea {...props} rows={5} className={fieldClass} />
      ) : name === "price" ? (
        <span className="relative block">
          <span aria-hidden="true" className="absolute top-3 left-3 text-base text-secondary">₹</span>
          <input {...props} type="number" min="0" step="0.01" className={fieldClass + " pl-8"} />
        </span>
      ) : (
        <input {...props} className={fieldClass} />
      )}
    </label>
  );
}

function PhotoField({ current, editing }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function selectPhoto(event) {
    const input = event.target;
    const file = input.files[0];
    let message = "";
    if (input.files.length > 1) message = "Choose just one photo.";
    else if (file && !["image/jpeg", "image/png"].includes(file.type)) message = "Choose a JPG or PNG photo.";
    else if (file?.size > 5 * 1024 * 1024) message = "Choose a photo up to 5 MB.";
    input.setCustomValidity(message);
    setError(message);
    setPreview(file && !message ? URL.createObjectURL(file) : null);
  }

  return (
    <div>
      <label htmlFor="image" className="mb-2 block text-sm font-semibold">
        {editing ? "Replace photo (optional)" : "Photo"}
      </label>
      <div className="relative flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-divider bg-footer px-4 py-7 text-center hover:border-primary focus-within:border-primary">
        {preview || current ? (
          <img src={preview || current} alt={preview ? "Selected photo" : "Current photo"} className="h-32 w-48 rounded-lg object-cover" />
        ) : <ImagePlus aria-hidden="true" className="size-9 text-primary" />}
        <span className="font-semibold">Drag a photo here or click to browse</span>
        <span id="photo-help" className="text-sm text-secondary">JPG or PNG, up to 5 MB</span>
        <input type="file" name="listing[image]" id="image" required={!editing}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          accept="image/jpeg,image/png" aria-describedby="photo-help" onChange={selectPhoto} />
      </div>
      <FormError>{error}</FormError>
    </div>
  );
}

export function Component() {
  const session = useSession();
  const { id } = useParams();
  const { listing, missing } = useLoaderData() ?? {};
  const { submit, pending, error } = useListingMutation(id ? "PUT" : "POST", id ? `/listings/${id}` : "/listings");
  const heading = id ? "Edit Listing" : "Create New Listing";

  if (!session || (id && !listing)) return <ErrorPage missing={missing} listing />;
  if (!session.user || (id && listing.owner?._id !== session.user._id)) {
    const message = !session.user ? "Log in to manage listings." : "Only the owner can edit this listing.";
    return <Layout><div className="page-container py-12">
      <p role="alert" className="mb-4">{message}</p>
      <a className="underline" href={listing ? `/listings/${id}` : "/listings"}>{listing ? "Back to listing" : "Back to Explore"}</a>
    </div></Layout>;
  }

  return (
    <Layout>
      <title>{`${heading} | TripNest`}</title>
      <div className="bg-footer/60 px-4 py-8 sm:px-6 sm:py-12">
        <section className="mx-auto max-w-[700px] rounded-xl bg-white p-5 shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-8">
          <h1 className="mb-8 text-3xl font-bold">{heading}</h1>
          <form className="space-y-6" onSubmit={submit} method="post" encType="multipart/form-data">
            <Field name="title" label="Property Title" value={listing?.title} placeholder="E.g., Sunny Beachfront Villa" />
            <fieldset>
              <legend className="mb-3 text-sm font-semibold">Property category</legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries({ "": "Uncategorized", ...categories }).map(([value, label]) => (
                  <label key={value} className="cursor-pointer">
                    <input className="peer sr-only" type="radio" name="listing[category]" value={value}
                      defaultChecked={(listing?.category ?? "") === value} />
                    <span className="block rounded-full bg-footer px-4 py-2 text-sm font-medium hover:bg-divider peer-checked:bg-primary-hover peer-checked:text-white peer-focus-visible:outline-2">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field name="description" label="Description" value={listing?.description} placeholder="Describe what makes your place special..." />
            <div className="grid gap-6 sm:grid-cols-2">
              <Field name="location" label="Location (City, Region)" value={listing?.location} placeholder="E.g., Bali, Indonesia" />
              <Field name="country" label="Country" value={listing?.country} placeholder="E.g., Indonesia" />
            </div>
            <Field name="price" label="Price per Night" value={listing?.price} placeholder="0.00" />
            <PhotoField current={listing?.image?.url} editing={Boolean(id)} />
            <FormError>{error}</FormError>
            <button type="submit" disabled={pending}
              className="w-full cursor-pointer rounded-lg bg-primary py-4 text-lg font-bold text-white transition-shadow hover:shadow-lg disabled:cursor-wait disabled:opacity-70">
              {pending ? "Saving…" : id ? "Save Changes" : "Publish Listing"}
            </button>
          </form>
        </section>
      </div>
    </Layout>
  );
}
