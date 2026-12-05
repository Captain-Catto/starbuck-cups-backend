import sequelize from "../config/database";

// Import all models
import { AdminUser, AdminUserModel, AdminRole } from "./AdminUser";
import { AdminRefreshToken, AdminRefreshTokenModel } from "./AdminRefreshToken";
import { AdminAuditLog, AdminAuditLogModel } from "./AdminAuditLog";
import { AdminRole as AdminRoleEntity, AdminRolePermission, AdminRoleModel, AdminRolePermissionModel } from "./AdminRole";
import { Customer, CustomerModel } from "./Customer";
import { CustomerAddress, CustomerAddressModel } from "./CustomerAddress";
import { CustomerPhone, CustomerPhoneModel } from "./CustomerPhone";
import { Color, ColorModel } from "./Color";
import { Capacity, CapacityModel } from "./Capacity";
import { Category, CategoryModel } from "./Category";
import { Product, ProductModel } from "./Product";
import {
  ProductTranslation,
  ProductTranslationModel,
  ProductLocale,
} from "./ProductTranslation";
import { ProductCategory, ProductCategoryModel } from "./ProductCategory";
import { ProductColor, ProductColorModel } from "./ProductColor";
import { ProductImage, ProductImageModel } from "./ProductImage";
import { Order, OrderModel, OrderType, OrderStatus } from "./Order";
import { OrderItem, OrderItemModel } from "./OrderItem";
import { Consultation, ConsultationModel, ConsultationStatus } from "./Consultation";
import { ConsultationItem, ConsultationItemModel } from "./ConsultationItem";
import { HeroImage, HeroImageModel } from "./HeroImage";
import { ProductAnalytics, ProductAnalyticsModel } from "./ProductAnalytics";
import { PromotionalBanner, PromotionalBannerModel } from "./PromotionalBanner";
import { Setting, SettingModel } from "./Setting";
import { News, NewsModel, NewsStatus } from "./News";
import { NewsTranslation, NewsTranslationModel, NewsLocale } from "./NewsTranslation";

// Initialize all models
const models = {
  AdminUser: AdminUserModel(sequelize),
  AdminRefreshToken: AdminRefreshTokenModel(sequelize),
  AdminRole: AdminRoleModel(sequelize),
  AdminRolePermission: AdminRolePermissionModel(sequelize),
  AdminAuditLog: AdminAuditLogModel(sequelize),
  Customer: CustomerModel(sequelize),
  CustomerAddress: CustomerAddressModel(sequelize),
  CustomerPhone: CustomerPhoneModel(sequelize),
  Color: ColorModel(sequelize),
  Capacity: CapacityModel(sequelize),
  Category: CategoryModel(sequelize),
  Product: ProductModel(sequelize),
  ProductTranslation: ProductTranslationModel(sequelize),
  ProductCategory: ProductCategoryModel(sequelize),
  ProductColor: ProductColorModel(sequelize),
  ProductImage: ProductImageModel(sequelize),
  Order: OrderModel(sequelize),
  OrderItem: OrderItemModel(sequelize),
  Consultation: ConsultationModel(sequelize),
  ConsultationItem: ConsultationItemModel(sequelize),
  HeroImage: HeroImageModel(sequelize),
  ProductAnalytics: ProductAnalyticsModel(sequelize),

  PromotionalBanner: PromotionalBannerModel(sequelize),
  Setting: SettingModel(sequelize),
  News: NewsModel(sequelize),
  NewsTranslation: NewsTranslationModel(sequelize),
};

// Define associations
Object.values(models).forEach((model) => {
  const m = model as { associate?: (m: Record<string, unknown>) => void };
  if (m.associate) {
    m.associate(models);
  }
});

export {
  sequelize,
  models,
  AdminUser,
  AdminRole,
  AdminRefreshToken,
  AdminRoleEntity,
  AdminRolePermission,
  AdminAuditLog,
  Customer,
  CustomerAddress,
  CustomerPhone,
  Color,
  Capacity,
  Category,
  Product,
  ProductTranslation,
  ProductLocale,
  ProductCategory,
  ProductColor,
  ProductImage,
  Order,
  OrderType,
  OrderStatus,
  OrderItem,
  Consultation,
  ConsultationStatus,
  ConsultationItem,
  HeroImage,
  ProductAnalytics,

  PromotionalBanner,
  Setting,
  News,
  NewsStatus,
  NewsTranslation,
  NewsLocale,
};

export default models;
