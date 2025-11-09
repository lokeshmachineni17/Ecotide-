import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const monitoringSites = pgTable("monitoring_sites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  location: text("location").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  status: text("status").notNull().default("online"), // online, offline, maintenance
  lastUpdate: timestamp("last_update").defaultNow(),
  healthScore: real("health_score").default(0),
});

export const sensorReadings = pgTable("sensor_readings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteId: varchar("site_id").notNull().references(() => monitoringSites.id),
  timestamp: timestamp("timestamp").defaultNow(),
  phLevel: real("ph_level"),
  temperature: real("temperature"),
  dissolvedOxygen: real("dissolved_oxygen"),
  nitrates: real("nitrates"),
  turbidity: real("turbidity"),
});

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteId: varchar("site_id").notNull().references(() => monitoringSites.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priority: text("priority").notNull(), // high, medium, low
  alertType: text("alert_type").notNull(), // prediction, anomaly, maintenance
  confidence: real("confidence"),
  eta: text("eta"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertMonitoringSiteSchema = createInsertSchema(monitoringSites).omit({
  id: true,
  lastUpdate: true,
});

export const insertSensorReadingSchema = createInsertSchema(sensorReadings).omit({
  id: true,
  timestamp: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export type InsertMonitoringSite = z.infer<typeof insertMonitoringSiteSchema>;
export type InsertSensorReading = z.infer<typeof insertSensorReadingSchema>;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

export type MonitoringSite = typeof monitoringSites.$inferSelect;
export type SensorReading = typeof sensorReadings.$inferSelect;
export type Alert = typeof alerts.$inferSelect;

// WebSocket message types
export const wsMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("sensor_update"),
    data: z.object({
      siteId: z.string(),
      readings: insertSensorReadingSchema,
    }),
  }),
  z.object({
    type: z.literal("alert_created"),
    data: insertAlertSchema.extend({ id: z.string() }),
  }),
  z.object({
    type: z.literal("site_status_update"),
    data: z.object({
      siteId: z.string(),
      status: z.string(),
      healthScore: z.number(),
    }),
  }),
]);

export type WSMessage = z.infer<typeof wsMessageSchema>;
