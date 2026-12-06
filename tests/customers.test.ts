import { describe, expect, it } from "vitest";
import { displayPhone, filterCustomers, normalisePhone, summariseCustomers, type CustomerOrderRow } from "@/lib/customers";

const row = (o: Partial<CustomerOrderRow>): CustomerOrderRow => ({
  customer_id: null, customer_name: "Ana", customer_phone: "09171234567", total: 100,
  payment_status: "paid", status: "completed", created_at: "2026-12-01T02:00:00Z", ...o,
});

describe("normalisePhone", () => {
  it("treats the usual Philippine spellings as one number", () => {
    for (const p of ["09171234567", "0917 123 4567", "+63 917 123 4567", "639171234567", "9171234567"])
      expect(normalisePhone(p)).toBe("09171234567");
  });
  it("rejects missing or too-short numbers", () => {
    expect(normalisePhone(null)).toBeNull();
    expect(normalisePhone("")).toBeNull();
    expect(normalisePhone("12-34")).toBeNull();
  });
  it("keeps landlines as digits", () => expect(normalisePhone("(038) 501-1234")).toBe("0385011234"));
});

describe("summariseCustomers", () => {
  it("groups the same phone written differently and counts orders and paid spend", () => {
    const list = summariseCustomers([
      row({ customer_phone: "09171234567", total: 150, created_at: "2026-12-01T02:00:00Z" }),
      row({ customer_phone: "+63 917 123 4567", total: "250.50", created_at: "2026-12-03T02:00:00Z" }),
      row({ customer_phone: "0917-123-4567", total: 99, payment_status: "unpaid", created_at: "2026-12-02T02:00:00Z" }),
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ phone: "09171234567", orders: 3, spent: 400.5, lastVisit: "2026-12-03T02:00:00Z", firstVisit: "2026-12-01T02:00:00Z" });
  });
  it("uses the newest name and keeps other names without case duplicates", () => {
    const [c] = summariseCustomers([
      row({ customer_name: "ana", created_at: "2026-12-01T00:00:00Z" }),
      row({ customer_name: "Ana  Cruz", created_at: "2026-12-05T00:00:00Z" }),
      row({ customer_name: "Ana", created_at: "2026-12-02T00:00:00Z" }),
    ]);
    expect(c.name).toBe("Ana Cruz");
    expect(c.otherNames).toEqual(["Ana"]);
  });
  it("does not count refunded, unpaid or cancelled orders as spent", () => {
    const [c] = summariseCustomers([
      row({ payment_status: "refunded", total: 500 }),
      row({ payment_status: "paid", status: "cancelled", total: 300 }),
      row({ payment_status: "paid", total: 120 }),
    ]);
    expect(c.spent).toBe(120);
    expect(c.orders).toBe(3);
  });
  it("keeps orders without a number apart, by account when there is one", () => {
    const list = summariseCustomers([
      row({ customer_phone: null, customer_id: "u1", customer_name: "Reg" }),
      row({ customer_phone: "", customer_name: "" }),
    ]);
    expect(list.map((c) => c.key).sort()).toEqual(["account:u1", "unknown"]);
    expect(list.find((c) => c.key === "unknown")?.name).toBe("No name or number");
    expect(list.find((c) => c.key === "account:u1")).toMatchObject({ hasAccount: true, phone: null });
  });
  it("sorts by last visit, newest first", () => {
    const list = summariseCustomers([
      row({ customer_phone: "09170000001", created_at: "2026-12-01T00:00:00Z" }),
      row({ customer_phone: "09170000002", created_at: "2026-12-04T00:00:00Z" }),
    ]);
    expect(list.map((c) => c.phone)).toEqual(["09170000002", "09170000001"]);
  });
});

describe("filterCustomers", () => {
  const list = summariseCustomers([
    row({ customer_name: "Maria Santos", customer_phone: "09171112222", total: 50, created_at: "2026-12-04T00:00:00Z" }),
    row({ customer_name: "Jun Reyes", customer_phone: "09183334444", total: 900, created_at: "2026-12-01T00:00:00Z" }),
    row({ customer_name: "Jun Reyes", customer_phone: "09183334444", total: 10, created_at: "2026-12-02T00:00:00Z" }),
  ]);
  it("finds by name or any spelling of the number", () => {
    expect(filterCustomers(list, "maria", "recent").map((c) => c.name)).toEqual(["Maria Santos"]);
    expect(filterCustomers(list, "+63 918", "recent").map((c) => c.name)).toEqual(["Jun Reyes"]);
    expect(filterCustomers(list, "3334", "recent").map((c) => c.name)).toEqual(["Jun Reyes"]);
  });
  it("sorts by orders or spend", () => {
    expect(filterCustomers(list, "", "spent")[0].name).toBe("Jun Reyes");
    expect(filterCustomers(list, "", "orders")[0].name).toBe("Jun Reyes");
    expect(filterCustomers(list, "", "recent")[0].name).toBe("Maria Santos");
  });
  it("formats numbers for reading", () => {
    expect(displayPhone("09171234567")).toBe("0917 123 4567");
    expect(displayPhone(null)).toBe("—");
  });
});
