"use server";

import { prisma } from "@/lib/prisma";
import { sendWhatsApp } from "@/lib/whatsapp";

/* ============================================================
   1️⃣ APPOINTMENT CONFIRMATION WHATSAPP
   Template: salon_appointment_confirmation
   ============================================================ */

export async function notifyAppointmentConfirmed(appointmentId: number) {
  console.log("🟢 notifyAppointmentConfirmed:", appointmentId);

  try {
    const appointment = await prisma.app_invoice_1.findUnique({
      where: { id: appointmentId },
      select: {
        details: true,
        appdate: true,
        itime: true,
        client: true,
      },
    });

    console.log("📋 Appointment:", appointment);

    if (!appointment) throw new Error("Appointment not found");

    const client = await prisma.client.findUnique({
      where: { id: appointment.client },
      select: {
        name: true,
        cont: true,
      },
    });

    console.log("👤 Client:", client);

    if (!client?.cont) {
      console.warn("⚠️ Client WhatsApp number missing");
      return { success: true };
    }

    // 🛡️ SAFE VALUES (NO EMPTY STRINGS)
    const clientName =
      client.name && client.name.trim().length > 0
        ? client.name.trim()
        : "Customer";

    const serviceName =
      appointment.details && appointment.details.trim().length > 0
        ? appointment.details.trim()
        : "Your appointment";

    const appointmentDate = appointment.appdate
      ? appointment.appdate.toLocaleDateString("en-IN")
      : "Today";

    const appointmentTime =
      appointment.itime && appointment.itime.trim().length > 0
        ? appointment.itime
        : "—";

    const components = [
      {
        type: "body",
        parameters: [
          { type: "text", text: clientName },       // {{1}}
          { type: "text", text: serviceName },      // {{2}}
          { type: "text", text: appointmentDate },  // {{3}}
          { type: "text", text: appointmentTime },  // {{4}}
        ],
      },
    ];

    console.log("📨 Sending appointment WhatsApp:", components);

    await sendWhatsApp(
      client.cont,
      "salon_appointment_confirmation",
      components,
      "en"
    );

    return { success: true };
  } catch (error: any) {
    console.error("❌ Appointment WhatsApp Error:", error);
    return { success: false, error: error.message };
  }
}

/* ============================================================
   2️⃣ BILL / ORDER RECEIVED WHATSAPP
   Template: salon_billing
   ============================================================ */

export async function notifyBillingGenerated(orderId: number) {
  console.log("🟢 notifyBillingGenerated:", orderId);

  try {
    // 1️⃣ Fetch bill with REAL invoice number
    const bill = await prisma.invoice_1.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        inv: true,     // ✅ IMPORTANT (real invoice number)
        client: true,
      },
    });

    console.log("🧾 Bill:", bill);

    if (!bill || !bill.inv) {
      throw new Error("Bill or invoice number not found");
    }

    // 2️⃣ Fetch client WhatsApp number
    const client = await prisma.client.findUnique({
      where: { id: bill.client },
      select: {
        cont: true,
      },
    });

    console.log("👤 Client:", client);

    if (!client?.cont) {
      console.warn("⚠️ Client WhatsApp number missing");
      return { success: true };
    }

    // 3️⃣ Build LIVE dynamic invoice link
    // Example:
    // https://2025.shivsoftsindia.in/live_demo/invoice.php?inv=6
    const billUrl = `https://2025.shivsoftsindia.in/live_demo/invoice.php?inv=${bill.inv}`;

    console.log("🔗 Invoice URL:", billUrl);

    // 4️⃣ WhatsApp template parameters
    const components = [
      {
        type: "body",
        parameters: [
          { type: "text", text: billUrl },                     // {{1}}
          { type: "text", text: "Thank you for visiting us!" }, // {{2}}
        ],
      },
    ];

    console.log("📨 Sending billing WhatsApp:", components);

    // 5️⃣ Send WhatsApp
    await sendWhatsApp(
      client.cont,
      "salon_billing",
      components,
      "en"
    );

    console.log("✅ Billing WhatsApp sent successfully");

    return { success: true };
  } catch (error: any) {
    console.error("❌ Billing WhatsApp Error:", error);
    return { success: false, error: error.message };
  }
}

/* ============================================================
   3️⃣ ORDER RECEIVED (ALIAS FOR POLLING / CRON)
   ============================================================ */

export async function notifyOrderReceived(orderId: number) {
  console.log("🔔 notifyOrderReceived (alias):", orderId);
  return notifyBillingGenerated(orderId);
}

/* ============================================================
   4️⃣ LEGACY COMBINED FUNCTION
   ============================================================ */

export async function sendAppointmentAndBillMessage(
  appointmentId: number,
  invoiceId: number
) {
  await notifyAppointmentConfirmed(appointmentId);
  await notifyBillingGenerated(invoiceId);
  return { success: true };
}
