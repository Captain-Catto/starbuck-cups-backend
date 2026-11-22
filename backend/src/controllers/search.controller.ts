import { logger } from "@/utils/logger";
/**
 * Controller xử lý các request search sử dụng MeiliSearch
 */
import { Request, Response } from "express";
import {
  meilisearchService,
  type SearchOptions,
  type SearchableProduct,
  type SearchableCategory,
  type SearchableColor,
  type SearchableCapacity,
  type SearchableCustomer,
} from "../services/meilisearch.service";

const parseIdList = (value: unknown): string[] => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item).split(","))
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

// Public search endpoints must only ever expose active records. The filter is
// fixed server-side: never build it from query params (Meili filter injection).
const PUBLIC_ACTIVE_FILTER = "isActive = true";
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_LIMIT = 50;
const MAX_OFFSET = 1000;

const clampInt = (value: unknown, fallback: number, max: number): number => {
  const n = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, max);
};
const clampLimit = (value: unknown, fallback = 20) => clampInt(value, fallback, MAX_LIMIT) || fallback;
const clampOffset = (value: unknown) => clampInt(value, 0, MAX_OFFSET);
const safeIds = (value: unknown) => parseIdList(value).filter((id) => SAFE_ID.test(id)).slice(0, 50);

export class SearchController {
  // ==================== PRODUCT SEARCH ====================

  /**
   * GET /api/search/products
   * Tìm kiếm sản phẩm với filter và pagination
   */
  async searchProducts(req: Request, res: Response) {
    try {
      const {
        q = "",
        limit = 20,
        offset = 0,
        categoryIds,
        colorIds,
        capacityIds,
        sortBy = "relevance",
      } = req.query;

      const options: SearchOptions = {
        limit: clampLimit(limit),
        offset: clampOffset(offset),
      };

      // Thêm filters nếu có
      const filters: string[] = [];

      filters.push(PUBLIC_ACTIVE_FILTER);

      if (categoryIds) {
        const ids = safeIds(categoryIds);
        if (ids.length > 0) {
          filters.push(
            `categories.id IN [${ids.map((id) => `"${id}"`).join(", ")}]`
          );
        }
      }

      if (colorIds) {
        const ids = safeIds(colorIds);
        if (ids.length > 0) {
          filters.push(
            `colors.id IN [${ids.map((id) => `"${id}"`).join(", ")}]`
          );
        }
      }

      if (capacityIds) {
        const ids = safeIds(capacityIds);
        if (ids.length > 0) {
          filters.push(
            `capacity.id IN [${ids.map((id) => `"${id}"`).join(", ")}]`
          );
        }
      }

      if (filters.length > 0) {
        options.filters = filters;
      }

      // Thêm sort
      if (sortBy === "name") {
        options.sort = ["name:asc"];
      } else if (sortBy === "createdAt") {
        options.sort = ["createdAt:desc"];
      }

      const results = await meilisearchService.searchProducts(
        String(q),
        options
      );

      res.json({
        success: true,
        data: results,
        query: q,
        pagination: {
          limit: clampLimit(limit),
          offset: clampOffset(offset),
          total: results.estimatedTotalHits,
        },
      });
    } catch (error) {
      logger.error("❌ Error searching products:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm sản phẩm",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  /**
   * GET /api/search/products/autocomplete
   * Tự động hoàn thành cho sản phẩm
   */
  async autocompleteProducts(req: Request, res: Response) {
    try {
      const { q = "", limit = 10 } = req.query;

      const results = await meilisearchService.searchProducts(String(q), {
        limit: clampLimit(limit),
        filters: [PUBLIC_ACTIVE_FILTER],
      });

      res.json({
        success: true,
        data: results.hits.map((hit: SearchableProduct) => ({
          id: hit.id,
          name: hit.name,
          slug: hit.slug,
          category: hit.categories?.[0]?.name || null,
          capacity: hit.capacity?.name || null,
          image: hit.images?.[0] || null,
        })),
      });
    } catch (error) {
      logger.error("❌ Error in products autocomplete:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tự động hoàn thành sản phẩm",
      });
    }
  }

  /**
   * GET /api/search/products/facets
   * Lấy facets/filters có sẵn cho sản phẩm
   */
  async getProductFacets(req: Request, res: Response) {
    try {
      // Sử dụng search với facets để lấy thông tin facet
      const results = await meilisearchService.searchProducts("", {
        limit: 0,
        filters: [PUBLIC_ACTIVE_FILTER],
        facets: ["categories.name", "colors.name", "capacity.name"],
      });

      res.json({
        success: true,
        data: results.facetDistribution || {},
      });
    } catch (error) {
      logger.error("❌ Error getting product facets:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy facets sản phẩm",
      });
    }
  }

  // ==================== CATEGORY SEARCH ====================

  /**
   * GET /api/search/categories
   * Tìm kiếm category
   */
  async searchCategories(req: Request, res: Response) {
    try {
      const { q = "", limit = 20, offset = 0 } = req.query;

      const options: SearchOptions = {
        limit: clampLimit(limit),
        offset: clampOffset(offset),
      };

      options.filters = [PUBLIC_ACTIVE_FILTER];

      const results = await meilisearchService.searchCategories(
        String(q),
        options
      );

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      logger.error("❌ Error searching categories:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm danh mục",
      });
    }
  }

  /**
   * GET /api/search/categories/autocomplete
   * Tự động hoàn thành cho category
   */
  async autocompleteCategories(req: Request, res: Response) {
    try {
      const { q = "", limit = 10 } = req.query;

      const results = await meilisearchService.searchCategories(String(q), {
        limit: clampLimit(limit),
        filters: [PUBLIC_ACTIVE_FILTER],
      });

      res.json({
        success: true,
        data: results.hits.map((hit: SearchableCategory) => ({
          id: hit.id,
          name: hit.name,
          slug: hit.slug,
        })),
      });
    } catch (error) {
      logger.error("❌ Error in categories autocomplete:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tự động hoàn thành danh mục",
      });
    }
  }

  // ==================== COLOR SEARCH ====================

  /**
   * GET /api/search/colors
   * Tìm kiếm màu sắc
   */
  async searchColors(req: Request, res: Response) {
    try {
      const { q = "", limit = 20, offset = 0 } = req.query;

      const options: SearchOptions = {
        limit: clampLimit(limit),
        offset: clampOffset(offset),
      };

      options.filters = [PUBLIC_ACTIVE_FILTER];

      const results = await meilisearchService.searchColors(String(q), options);

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      logger.error("❌ Error searching colors:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm màu sắc",
      });
    }
  }

  /**
   * GET /api/search/colors/autocomplete
   * Tự động hoàn thành cho màu sắc
   */
  async autocompleteColors(req: Request, res: Response) {
    try {
      const { q = "", limit = 10 } = req.query;

      const results = await meilisearchService.searchColors(String(q), {
        limit: clampLimit(limit),
        filters: [PUBLIC_ACTIVE_FILTER],
      });

      res.json({
        success: true,
        data: results.hits.map((hit: SearchableColor) => ({
          id: hit.id,
          name: hit.name,
          slug: hit.slug,
          hexCode: hit.hexCode,
        })),
      });
    } catch (error) {
      logger.error("❌ Error in colors autocomplete:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tự động hoàn thành màu sắc",
      });
    }
  }

  // ==================== CAPACITY SEARCH ====================

  /**
   * GET /api/search/capacities
   * Tìm kiếm dung tích
   */
  async searchCapacities(req: Request, res: Response) {
    try {
      const { q = "", limit = 20, offset = 0 } = req.query;

      const options: SearchOptions = {
        limit: clampLimit(limit),
        offset: clampOffset(offset),
      };

      options.filters = [PUBLIC_ACTIVE_FILTER];

      const results = await meilisearchService.searchCapacities(
        String(q),
        options
      );

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      logger.error("❌ Error searching capacities:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm dung tích",
      });
    }
  }

  /**
   * GET /api/search/capacities/autocomplete
   * Tự động hoàn thành cho dung tích
   */
  async autocompleteCapacities(req: Request, res: Response) {
    try {
      const { q = "", limit = 10 } = req.query;

      const results = await meilisearchService.searchCapacities(String(q), {
        limit: clampLimit(limit),
        filters: [PUBLIC_ACTIVE_FILTER],
      });

      res.json({
        success: true,
        data: results.hits.map((hit: SearchableCapacity) => ({
          id: hit.id,
          name: hit.name,
          slug: hit.slug,
          volumeMl: hit.volumeMl,
        })),
      });
    } catch (error) {
      logger.error("❌ Error in capacities autocomplete:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tự động hoàn thành dung tích",
      });
    }
  }

  // ==================== CUSTOMER SEARCH (ADMIN ONLY) ====================

  /**
   * GET /api/search/customers
   * Tìm kiếm khách hàng (admin only)
   */
  async searchCustomers(req: Request, res: Response) {
    try {
      const { q = "", limit = 20, offset = 0 } = req.query;

      const options: SearchOptions = {
        limit: clampLimit(limit),
        offset: clampOffset(offset),
      };

      const results = await meilisearchService.searchCustomers(
        String(q),
        options
      );

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      logger.error("❌ Error searching customers:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm khách hàng",
      });
    }
  }

  /**
   * GET /api/search/customers/autocomplete
   * Tự động hoàn thành cho khách hàng (admin only)
   */
  async autocompleteCustomers(req: Request, res: Response) {
    try {
      const { q = "", limit = 10 } = req.query;

      const results = await meilisearchService.searchCustomers(String(q), {
        limit: clampLimit(limit),
      });

      res.json({
        success: true,
        data: results.hits.map((hit: SearchableCustomer) => ({
          id: hit.id,
          fullName: hit.fullName,
          phone: hit.phone,
        })),
      });
    } catch (error) {
      logger.error("❌ Error in customers autocomplete:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tự động hoàn thành khách hàng",
      });
    }
  }

  // ==================== GLOBAL SEARCH ====================

  /**
   * GET /api/search/global
   * Tìm kiếm toàn bộ hệ thống
   */
  async globalSearch(req: Request, res: Response) {
    try {
      const { q = "" } = req.query;
      const limit = clampLimit(req.query.limit);

      const [products, categories, colors, capacities] = await Promise.all([
        meilisearchService.searchProducts(String(q), {
          limit: Math.ceil(limit / 2),
          filters: [PUBLIC_ACTIVE_FILTER],
        }),
        meilisearchService.searchCategories(String(q), {
          limit: Math.ceil(limit / 4),
          filters: [PUBLIC_ACTIVE_FILTER],
        }),
        meilisearchService.searchColors(String(q), {
          limit: Math.ceil(limit / 8),
          filters: [PUBLIC_ACTIVE_FILTER],
        }),
        meilisearchService.searchCapacities(String(q), {
          limit: Math.ceil(limit / 8),
          filters: [PUBLIC_ACTIVE_FILTER],
        }),
      ]);

      res.json({
        success: true,
        data: {
          products: products.hits,
          categories: categories.hits,
          colors: colors.hits,
          capacities: capacities.hits,
          totalResults:
            products.estimatedTotalHits +
            categories.estimatedTotalHits +
            colors.estimatedTotalHits +
            capacities.estimatedTotalHits,
        },
      });
    } catch (error) {
      logger.error("❌ Error in global search:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tìm kiếm toàn bộ",
      });
    }
  }
}

// Export instance
export const searchController = new SearchController();
