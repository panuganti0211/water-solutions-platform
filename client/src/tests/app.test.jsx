import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AdminLeadsExportUrl,
  AdminLeadsUrl,
  AdminMainCategoriesUrl,
  AdminProductsUrl,
  AdminProfileUrl,
  AdminSubCategoriesUrl,
  PublicCategories,
  PublicLeads,
  PublicProducts,
  PublicWebsiteContent,
  apiClient,
} from "../ApiConfig";
import { AppRoutes } from "../App";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";

const mockWebsiteContent = {
  companyName: "AquaVeda Water Solutions",
  tagline: "Pure Water Engineering",
  heroBadge: "Certified Systems",
  heroTitle: "Clean Water For Every Home",
  heroSubtitle: "Dynamic water purification and softening catalogue.",
  heroCtaText: "Explore Products",
  heroSecondaryCtaText: "Browse Categories",
  introTitle: "Tailored Water Solutions",
  introDescription: "Engineered for Indian homes.",
  highlights: [{ title: "RO & UV", description: "Safe drinking water", icon: "Droplets" }],
  whyChooseUsTitle: "Why Choose Us",
  whyChooseUs: [{ title: "Local Support", description: "Expert care", icon: "Wrench" }],
  phone: "+91 98765 43210",
  email: "test@example.com",
  address: "Bengaluru",
  businessHours: "9 AM - 6 PM",
  footerText: "Water discovery platform",
};

const mockMainCategories = [
  {
    _id: "mc-home",
    name: "Home Water Solutions",
    slug: "home-water-solutions",
    description: "Drinking water purifiers",
    displayOrder: 1,
    status: "active",
    showOnHomepage: true,
    subCategoryCount: 1,
    productCount: 0,
  },
  {
    _id: "mc-soft",
    name: "Water Softeners",
    slug: "water-softeners",
    description: "Whole-house softeners",
    displayOrder: 2,
    status: "active",
    showOnHomepage: true,
    subCategoryCount: 1,
    productCount: 1,
  },
];

const mockSubCategories = [
  {
    _id: "sc-uv",
    name: "UV Water Purifiers",
    slug: "uv-water-purifiers",
    description: "UV systems",
    mainCategoryId: { _id: "mc-home", name: "Home Water Solutions", slug: "home-water-solutions" },
    displayOrder: 1,
    status: "active",
    productCount: 0,
  },
  {
    _id: "sc-auto",
    name: "Automatic Water Softeners",
    slug: "automatic-water-softeners",
    description: "Automatic softeners",
    mainCategoryId: { _id: "mc-soft", name: "Water Softeners", slug: "water-softeners" },
    displayOrder: 1,
    status: "active",
    productCount: 1,
  },
];

const mockPublicCategoriesTree = [
  {
    ...mockMainCategories[0],
    type: "main",
    children: [mockSubCategories[0]],
  },
  {
    ...mockMainCategories[1],
    type: "main",
    children: [mockSubCategories[1]],
  },
];

const mockProduct = {
  _id: "prod-as2",
  name: "AS2",
  slug: "as2",
  description: "Automatic softener for 2-3 bathroom homes.",
  mainCategoryId: { _id: "mc-soft", name: "Water Softeners", slug: "water-softeners" },
  subCategoryId: {
    _id: "sc-auto",
    name: "Automatic Water Softeners",
    slug: "automatic-water-softeners",
  },
  images: ["/images/products/water-softener.svg"],
  specifications: [
    { key: "Resin Volume", value: "25 Litres" },
    { key: "Max Flow Rate", value: "2,000 LPH" },
  ],
  features: ["Digital LCD valve"],
  price: null,
  showPrice: false,
  productCode: "WS-AS2",
  isFeatured: true,
  status: "active",
  displayOrder: 1,
};

function renderAt(initialRoute) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe("Water Solutions Frontend (Feature Components + ApiConfig)", () => {
  let adminProfileAuthorized = false;

  beforeEach(() => {
    vi.restoreAllMocks();
    adminProfileAuthorized = false;

    vi.spyOn(apiClient, "get").mockImplementation(async (url, config) => {
      if (url === PublicWebsiteContent) {
        return { data: { success: true, data: mockWebsiteContent } };
      }
      if (url === PublicCategories) {
        return { data: { success: true, data: mockPublicCategoriesTree } };
      }
      if (url === PublicProducts) {
        return {
          data: {
            success: true,
            data: [mockProduct],
            meta: { total: 1, page: 1, limit: 12, totalPages: 1 },
          },
        };
      }
      if (url === `${PublicProducts}/as2`) {
        return {
          data: {
            success: true,
            data: {
              product: mockProduct,
              breadcrumbs: [
                { _id: "mc-soft", name: "Water Softeners", slug: "water-softeners" },
                {
                  _id: "sc-auto",
                  name: "Automatic Water Softeners",
                  slug: "automatic-water-softeners",
                },
              ],
              relatedProducts: [],
            },
          },
        };
      }
      if (url === AdminProfileUrl) {
        if (!adminProfileAuthorized) {
          throw new Error("Unauthorized");
        }
        return {
          data: {
            success: true,
            data: {
              id: "admin-1",
              name: "Owner",
              email: "owner@example.com",
              status: "active",
            },
          },
        };
      }
      if (url === AdminMainCategoriesUrl) {
        return {
          data: { success: true, data: mockMainCategories },
        };
      }
      if (url === AdminSubCategoriesUrl) {
        const filterMain = config?.params?.mainCategoryId;
        const filtered = filterMain
          ? mockSubCategories.filter((s) => s.mainCategoryId._id === filterMain)
          : mockSubCategories;
        return {
          data: { success: true, data: filtered },
        };
      }
      if (url === AdminProductsUrl) {
        return {
          data: {
            success: true,
            data: [mockProduct],
            meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
          },
        };
      }
      if (url === AdminLeadsUrl) {
        return {
          data: {
            success: true,
            data: [
              {
                _id: "lead-101",
                customerName: "Asha Devi",
                customerMobile: "9876543211",
                productNameSnapshot: "AS2",
                categoryNameSnapshot: "Water Softeners / Automatic Water Softeners",
                source: "printed-qr",
                consent: {
                  accepted: true,
                  acceptedAt: new Date().toISOString(),
                },
                status: "New",
                notes: "",
                smsStatus: "sent",
                createdAt: new Date().toISOString(),
              },
            ],
            meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
          },
        };
      }
      if (url === AdminLeadsExportUrl) {
        return { data: new Blob(["xlsx"]) };
      }
      throw new Error(`Unhandled mocked GET url: ${url}`);
    });
  });

  it("renders Main Categories, Subcategory chips, and featured products on homepage without cart/checkout", async () => {
    renderAt("/");

    await waitFor(() => {
      expect(screen.getByText("Clean Water For Every Home")).toBeInTheDocument();
    });

    expect(screen.getAllByText("Home Water Solutions").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Water Softeners").length).toBeGreaterThan(0);
    expect(screen.getByText("AS2")).toBeInTheDocument();
    expect(screen.queryByText(/add to cart/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/checkout/i)).not.toBeInTheDocument();
  });

  it("supports product browsing and category filtering on /products", async () => {
    const user = userEvent.setup();
    renderAt("/products");

    await waitFor(() => {
      expect(screen.getByText("All Water Solutions")).toBeInTheDocument();
      expect(screen.getByText("AS2")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /UV Water Purifiers/i }));
    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        PublicProducts,
        expect.objectContaining({
          params: expect.objectContaining({ categoryId: "sc-uv" }),
        })
      );
    });
  });

  it("renders product detail specs and \"I'm Interested\" CTA", async () => {
    renderAt("/products/as2");

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "AS2" })).toBeInTheDocument();
    });

    expect(screen.getByText("Resin Volume")).toBeInTheDocument();
    expect(screen.getByText("25 Litres")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /I'm Interested/i })).toHaveAttribute(
      "href",
      "/interested/as2"
    );
  });

  it("validates enquiry form and submits lead through ApiConfig endpoint", async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({
      data: {
        success: true,
        data: {
          leadId: "lead-1",
          productName: "AS2",
          categoryName: "Water Softeners / Automatic Water Softeners",
          customerName: "Rahul Kumar",
          smsStatus: "sent",
          submittedAt: new Date().toISOString(),
        },
      },
    });

    renderAt("/interested/as2");

    await waitFor(() => {
      expect(screen.getByText(/I'm Interested in AS2/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Submit Enquiry/i }));
    await waitFor(() => {
      expect(screen.getByText(/Please enter your full name/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText("e.g. Rahul Kumar"), "Rahul Kumar");
    await user.type(screen.getByPlaceholderText("9876543210"), "9876543210");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(screen.getByText(/Thank You, Rahul Kumar!/i)).toBeInTheDocument();
    });
    expect(postSpy).toHaveBeenCalledWith(
      PublicLeads,
      expect.objectContaining({ name: "Rahul Kumar", mobile: "9876543210", consent: true })
    );
  });

  it("renders separate Admin Main Categories, Subcategories, Products (cascading dropdown), and Leads pages", async () => {
    const user = userEvent.setup();
    renderAt("/admin/leads");

    await waitFor(() => {
      expect(screen.getByText(/Admin Portal Sign In/i)).toBeInTheDocument();
    });

    adminProfileAuthorized = true;
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => "blob:mock");
    } else {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
    }
    URL.revokeObjectURL = vi.fn();

    cleanup();
    renderAt("/admin/leads");

    await waitFor(() => {
      expect(screen.getByText("Customer Lead Management")).toBeInTheDocument();
      expect(screen.getByText("Asha Devi")).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText("Filter by lead status"), "New");
    await user.click(screen.getByRole("button", { name: /Export Filtered to Excel/i }));
    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        AdminLeadsExportUrl,
        expect.objectContaining({ responseType: "blob" })
      );
    });

    cleanup();
    renderAt("/admin/main-categories");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Main Categories" })).toBeInTheDocument();
      expect(screen.getByText("Home Water Solutions")).toBeInTheDocument();
    });

    cleanup();
    renderAt("/admin/sub-categories");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Subcategories" })).toBeInTheDocument();
      expect(screen.getByText("UV Water Purifiers")).toBeInTheDocument();
    });

    cleanup();
    renderAt("/admin/products");
    await waitFor(() => {
      expect(screen.getByText("Product Catalogue CMS")).toBeInTheDocument();
      expect(screen.getByText("AS2")).toBeInTheDocument();
    });

    // Verify cascading MainCategory -> SubCategory dropdown in Add Product modal
    await user.click(screen.getByRole("button", { name: /Add Product/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Main Category \*/i)).toBeInTheDocument();
    });

    const mainSelect = screen.getByLabelText(/Main Category \*/i);
    const subSelect = screen.getByLabelText(/Subcategory \*/i);

    await user.selectOptions(mainSelect, "mc-soft");
    await waitFor(() => {
      expect(subSelect.value).toBe("");
      expect(apiClient.get).toHaveBeenCalledWith(AdminSubCategoriesUrl, {
        params: { mainCategoryId: "mc-soft" },
      });
    });
  });
});
