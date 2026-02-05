"use server";

import { prisma } from "@/lib/prisma";
import { sendWhatsApp } from "@/lib/whatsapp";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/**
 * FETCH: Gets saved automation rules for a client
 */
export async function getClientAutomations(clientId) {
  try {
    return await prisma.automationConfig.findMany({
      where: { clientId: String(clientId) },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Database Fetch Error:", error);
    return [];
  }
}

/**
 * SAVE: Creates a new automation rule without database schema changes
 */
export async function saveAutomationAction(clientId, formData) {
  try {
    const eventType = String(formData.get("eventType"));
    const templateName = String(formData.get("templateName"));
    const delayValue = parseInt((formData.get("delayValue") || "0").toString());
    const delayUnit = (formData.get("delayUnit") || "Minutes").toString();

    if (!eventType || !templateName) throw new Error("Missing required fields");

    await prisma.automationConfig.create({
      data: {
        clientId: String(clientId),
        eventType,
        templateName,
        delayValue,
        delayUnit,
        isActive: true,
      },
    });

    revalidatePath(`/admin/clients/${clientId}/automation`);
  } catch (error) {
    console.error("Save Error:", error);
    return { error: error.message };
  }
  redirect(`/admin/clients/${clientId}/automation`);
}

/**
 * TRIGGER: Fetches real data from legacy tables & dispatches WhatsApp
 */
export async function triggerAutomationManual(configId) {
  try {
    const numericConfigId = typeof configId === "string" ? parseInt(configId) : configId;
    const config = await prisma.automationConfig.findUnique({
      where: { id: numericConfigId },
    });

    if (!config) throw new Error("Automation configuration not found");

    // 1. Fetch Real Data from Legacy Tables
    const clientId = parseInt(config.clientId);
    
    // Parallel fetching from your existing PHP-managed tables
    const [customer, invoice, pending, wallet] = await Promise.all([
      prisma.customer.findUnique({ where: { id: clientId } }),
      prisma.invoice.findFirst({ where: { clientId }, orderBy: { id: 'desc' } }),
      prisma.pendingPayment.findFirst({ where: { clientId } }),
      prisma.walletHistory.findFirst({ where: { clientId }, orderBy: { id: 'desc' } })
    ]);

    const testPhone = customer?.phone || "916284829170";

    // 2. Dynamic Parameter Logic (BODY + BUTTON)
    const templateConfig = {
      name: config.templateName,
      language: "en", // Matches 'English' in your dashboard
    };

    const components = [
      {
        type: "body",
        parameters: [
          { type: "text", text: customer?.name || "Client" },           // {{1}} Name
          { type: "text", text: "Salon Service" },                     // {{2}} Context
          { type: "text", text: `Rs. ${wallet?.balanceAfter || 0}` },  // {{3}} Wallet Balance
          { type: "text", text: `Rs. ${pending?.pendingAmount || 0}` },// {{4}} Pending Amount
        ],
      },
      {
        type: "button",
        sub_type: "url",
        index: "0",
        parameters: [
          { type: "text", text: `pay_${invoice?.id || 'now'}` },       // Dynamic URL token
        ],
      },
    ];

    // 3. Dispatch via WhatsApp Cloud API
    const result = await sendWhatsApp(
      testPhone,
      templateConfig.name,
      components,
      templateConfig.language
    );

    // 4. Log Activity in the local Audit Log
    await prisma.automationQueue.create({
      data: {
        eventType: config.eventType,
        templateName: config.templateName,
        status: result.success ? "DELIVERED" : "ERROR",
        processed: true,
        scheduledFor: new Date(),
        payload: {
          phone: testPhone,
          paramsSent: components.length,
          wallet: wallet?.balanceAfter || 0,
        },
      },
    });

    if (!result.success) {
      throw new Error(result.error?.message || "WhatsApp API rejected message");
    }

    return { success: true };
  } catch (error) {
    console.error("Manual Trigger Error:", error);
    return { success: false, error: error.message };
  }
}