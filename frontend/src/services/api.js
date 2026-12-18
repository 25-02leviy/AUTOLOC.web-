// Adaptateur HTTP entre l'interface et les routes NestJS.
// Les conversions ci-dessous gardent les pages simples tout en respectant les DTO du backend.

// Garde le même hôte que le frontend : localhost hors réseau, ou l'IP du PC depuis le téléphone.
const API_BASE_URL = (import.meta.env.VITE_API_URL || `http://${window.location.hostname || "localhost"}:3000`).replace(/\/$/, "");

class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ApiError";
    this.response = { status, data: { message } };
  }
}

function messageFrom(data) {
  if (Array.isArray(data?.message)) return data.message.join(" ");
  return data?.message || "Erreur API";
}

async function request(path, options = {}) {
  const { query, body, headers = {}, ...fetchOptions } = options;
  const queryString = query ? new URLSearchParams(query).toString() : "";
  const url = `${API_BASE_URL}${path}${queryString ? `?${queryString}` : ""}`;
  // Les routes protégées reçoivent toutes le JWT; FormData garde son boundary multipart natif.
  const token = localStorage.getItem("token");
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isFormData && body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...headers,
  };
  const response = await fetch(url, {
    ...fetchOptions,
    headers: requestHeaders,
    ...(body !== undefined
      ? { body: isFormData || typeof body === "string" ? body : JSON.stringify(body) }
      : {}),
  });

  const responseText = response.status === 204 ? "" : await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const error = new Error(messageFrom(data));
    error.response = { status: response.status, data };
    throw error;
  }
  // Signale une écriture réussie pour que les modules déjà affichés actualisent leurs données.
  if (["POST", "PUT", "PATCH", "DELETE"].includes(String(fetchOptions.method || "GET").toUpperCase())) {
    window.dispatchEvent(new Event("app:data-changed"));
  }
  return data;
}

function response(data) {
  return { data };
}

function listFrom(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function numberValue(value, label) {
  const number = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isFinite(number)) {
    throw new ApiError(`${label} doit être un nombre valide.`);
  }
  return number;
}

function integerValue(value, label) {
  const number = numberValue(value, label);
  if (!Number.isInteger(number)) {
    throw new ApiError(`${label} doit être un nombre entier.`);
  }
  return number;
}

// L'interface affiche les rôles en français; l'API attend ADMIN et MANAGER.
function mapRoleToBackend(role) {
  return {
    ADMINISTRATEUR: "ADMIN",
    GESTIONNAIRE: "MANAGER",
  }[role] || role;
}

function mapRoleToFrontend(role) {
  return {
    ADMIN: "ADMINISTRATEUR",
    MANAGER: "GESTIONNAIRE",
  }[role] || role;
}

function mapUser(user) {
  if (!user) return user;
  return {
    ...user,
    role: mapRoleToFrontend(user.role),
    active: user.isActive === undefined ? user.active : user.isActive === "1",
  };
}

// Le backend stocke le nom complet et les champs clients sous des noms différents de ceux des formulaires.
function mapClient(client) {
  const nameParts = (client.name || "").trim().split(/\s+/).filter(Boolean);
  return {
    ...client,
    firstName: nameParts.shift() || "",
    lastName: nameParts.join(" "),
    idNumber: client.NIF == null ? "" : String(client.NIF),
    driverLicenseNumber: client.NoPermis == null ? "" : String(client.NoPermis),
    address: client.Adresse || "",
    registeredAt: client.dateEnregistrement,
  };
}

function clientInput(data) {
  const output = {};
  if ("firstName" in data || "lastName" in data) {
    output.name = [data.firstName, data.lastName].filter(Boolean).join(" ").trim();
  }
  if ("address" in data) output.Adresse = data.address;
  if ("idNumber" in data) output.NIF = integerValue(data.idNumber, "Le numéro d'identité");
  if ("driverLicenseNumber" in data) {
    output.NoPermis = integerValue(data.driverLicenseNumber, "Le numéro de permis");
  }
  for (const key of ["email", "phone", "history"]) {
    if (key in data) output[key] = data[key];
  }
  return output;
}

function vehicleImageUrl(imagePath) {
  if (!imagePath || /^(https?:|data:|blob:)/i.test(imagePath)) return imagePath || "";
  const filename = imagePath.split(/[\\/]/).pop();
  return `${API_BASE_URL}/vehicles/image/${encodeURIComponent(filename)}`;
}

function mapVehicle(vehicle) {
  return {
    ...vehicle,
    categoryId: vehicle.category?.id == null
      ? (vehicle.categoryId == null ? "" : String(vehicle.categoryId))
      : String(vehicle.category.id),
    imageUrl: vehicleImageUrl(vehicle.imageUrl),
    dailyRate: Number(vehicle.dailyRate),
  };
}

// Les listes React comparent les ids de catégorie comme des chaînes venant des <select>.
function mapCategory(category) {
  return {
    ...category,
    id: String(category.id),
  };
}

// Le contrôleur véhicules attend un fichier "image", pas une chaîne base64 dans imageUrl.
function vehicleInput(data) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (key === "imageUrl") {
      if (typeof value !== "string" || !value.startsWith("data:")) continue;
      const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i);
      if (!match) throw new ApiError("Le fichier image sélectionné n'est pas valide.");
      let binary;
      try {
        binary = atob(match[2]);
      } catch {
        throw new ApiError("Impossible de décoder le fichier image sélectionné.");
      }
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[match[1].toLowerCase()];
      formData.append("image", new Blob([bytes], { type: match[1] }), `vehicle.${extension}`);
      continue;
    }
    if (value !== undefined && value !== null && value !== "") {
      formData.append(key, String(value));
    }
  }
  return formData;
}

function mapReservation(item) {
  return {
    ...item,
    // Reservation expose estimatedAmount; la page historique lit estimatedTotal.
    estimatedTotal: Number(item.estimatedAmount ?? item.estimatedTotal ?? 0),
    dailyRate: Number(item.dailyRate),
  };
}

function mapRental(item) {
  return {
    ...item,
    totalAmount: Number(item.totalAmount),
    paidAmount: Number(item.paidAmount || 0),
    dailyRate: Number(item.dailyRate),
  };
}

// Les anciens écrans affichent paymentDate; le backend persiste la date dans "date".
function mapPayment(item) {
  const methodLabels = {
    ESPECES: "Espèces",
    CARTE_BANCAIRE: "Carte bancaire",
    VIREMENT: "Virement bancaire",
    CHEQUE: "Chèque",
    AUTRE: "Autre",
  };
  return {
    ...item,
    paymentDate: item.date || item.paymentDate,
    paymentMethod: methodLabels[item.paymentMethod] || item.paymentMethod,
  };
}

function paymentMethodToBackend(method) {
  const methods = {
    "Carte bancaire": "CARTE_BANCAIRE",
    Espèces: "ESPECES",
    "Virement bancaire": "VIREMENT",
    Chèque: "CHEQUE",
    Autre: "AUTRE",
  };
  const mapped = methods[method];
  if (!mapped) throw new ApiError(`Le mode de paiement « ${method} » n'est pas pris en charge par le backend.`);
  return mapped;
}

function mapExpense(expense) {
  return {
    ...expense,
    date: typeof expense.date === "string" ? expense.date.slice(0, 10) : expense.date,
    amount: Number(expense.amount),
  };
}

function normalizeActivityLog(log) {
  return {
    ...log,
    timestamp: log.createdAt,
    user: log.user?.fullname || log.user?.username || "Système",
  };
}

async function queryForList(path) {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const payload = await request(path, {
      query: { page: String(page), limit: "100" },
    });
    items.push(...listFrom(payload));
    totalPages = Number(payload?.totalPages) || 1;
    page += 1;
  } while (page <= totalPages);
  return items;
}

const api = {
  auth: {
    request: async (path, options = {}) => response(await request(path, options)),
    setupStatus: async () => response(await request("/auth/setup-status")),
    setupAdmin: async (details) => {
      const result = await request("/auth/setup-admin", { method: "POST", body: details });
      return response({ ...result, user: mapUser(result.user) });
    },
    signIn: async (credentials) => {
      const result = await request("/auth/login", {
        method: "POST",
        body: {
          email: credentials.username || credentials.email,
          password: credentials.password,
        },
      });
      return response({ ...result, user: mapUser(result.user) });
    },
    me: async () => response(mapUser(await request("/auth/me"))),
  },

  users: {
    getAll: async () => response((await request("/users")).map(mapUser)),
    create: async (data) => {
      if (!data.password) {
        throw new ApiError("Le mot de passe initial est obligatoire pour créer un utilisateur.");
      }
      if (data.password.length < 8 || data.password.length > 30) {
        throw new ApiError("Le mot de passe doit contenir entre 8 et 30 caractères.");
      }
      const user = await request("/users", {
        method: "POST",
        body: {
          fullname: data.fullname,
          username: data.username,
          email: data.email,
          password: data.password,
          role: mapRoleToBackend(data.role),
        },
      });
      return response(mapUser(user));
    },
    update: async (id, patch) => {
      const activeOnly = Object.keys(patch).length === 1 && "active" in patch;
      const user = await request(
        activeOnly ? `/users/${id}/toggle-active` : `/users/${id}`,
        {
          method: "PATCH",
          body: activeOnly
            ? undefined
            : {
                ...patch,
                ...(patch.role ? { role: mapRoleToBackend(patch.role) } : {}),
                ...("active" in patch ? { isActive: patch.active ? "1" : "0" } : {}),
                ...("active" in patch ? { active: undefined } : {}),
              },
        },
      );
      return response(mapUser(user));
    },
    delete: async (id) => response(await request(`/users/${id}`, { method: "DELETE" })),
  },

  clients: {
    getAll: async () => response((await request("/clients")).map(mapClient)),
    create: async (data) => response(mapClient(await request("/clients", {
      method: "POST",
      body: clientInput(data),
    }))),
    update: async (id, data) => response(mapClient(await request(`/clients/${id}`, {
      method: "PATCH",
      body: clientInput(data),
    }))),
    delete: async (id) => response(await request(`/clients/${id}`, { method: "DELETE" })),
  },

  vehicles: {
    getAll: async () => response((await request("/vehicles")).map(mapVehicle)),
    create: async (data) => response(mapVehicle(await request("/vehicles", {
      method: "POST",
      body: vehicleInput(data),
    }))),
    update: async (id, data) => response(mapVehicle(await request(`/vehicles/${id}`, {
      method: "PATCH",
      body: vehicleInput(data),
    }))),
    delete: async (id) => response(await request(`/vehicles/${id}`, { method: "DELETE" })),
  },

  categories: {
    getAll: async () => response((await request("/categories")).map(mapCategory)),
    create: async (data) => response(await request("/categories", {
      // CategoryDto ne reçoit que "name"; les autres champs ont été retirés du formulaire.
      method: "POST",
      body: { name: data.name },
    })),
    update: async (id, data) => response(await request(`/categories/${id}`, {
      method: "PATCH",
      body: { name: data.name },
    })),
    delete: async (id) => response(await request(`/categories/${id}`, { method: "DELETE" })),
  },

  reservations: {
    getAll: async () => response((await queryForList("/reservations")).map(mapReservation)),
    create: async (data) => response(mapReservation(await request("/reservations", {
      method: "POST",
      body: {
        ...data,
        clientId: numberValue(data.clientId, "Le client"),
        vehicleId: numberValue(data.vehicleId, "Le véhicule"),
        dailyRate: numberValue(data.dailyRate, "Le tarif journalier"),
      },
    }))),
    update: async (id, data) => response(mapReservation(await request(`/reservations/${id}`, {
      method: "PATCH",
      body: {
        // N'envoie que les champs éditables; estimatedAmount est calculé par le serveur.
        ...(data.clientId !== undefined ? { clientId: numberValue(data.clientId, "Le client") } : {}),
        ...(data.vehicleId !== undefined ? { vehicleId: numberValue(data.vehicleId, "Le véhicule") } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
        ...(data.dailyRate !== undefined ? { dailyRate: numberValue(data.dailyRate, "Le tarif journalier") } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    }))),
    cancel: async (id) => response(mapReservation(await request(`/reservations/${id}`, {
      // L'API annule par mise à jour du statut, sans route /cancel dédiée.
      method: "PATCH",
      body: { status: "ANNULEE" },
    }))),
    delete: async (id) => response(await request(`/reservations/${id}`, { method: "DELETE" })),
  },

  rentals: {
    getAll: async () => response((await queryForList("/rentals")).map(mapRental)),
    create: async (data) => response(mapRental(await request("/rentals", {
      method: "POST",
      body: {
        clientId: numberValue(data.clientId, "Le client"),
        vehicleId: numberValue(data.vehicleId, "Le véhicule"),
        ...(data.reservationId !== undefined
          ? { reservationId: numberValue(data.reservationId, "La réservation") }
          : {}),
        startDate: data.startDate,
        expectedEndDate: data.expectedEndDate,
        startMileage: numberValue(data.startMileage, "Le kilométrage de départ"),
        dailyRate: numberValue(data.dailyRate, "Le tarif journalier"),
      },
    }))),
    update: async (id, data) => response(mapRental(await request(`/rentals/${id}`, {
      method: "PATCH",
      body: data,
    }))),
    returnVehicle: async (id, data) => response(mapRental(await request(`/rentals/${id}`, {
      // Le retour est un PATCH du contrat; le backend clôture aussi le véhicule lié.
      method: "PATCH",
      body: {
        status: "TERMINEE",
        actualEndDate: data.actualEndDate,
        endMileage: numberValue(data.endMileage, "Le kilométrage de retour"),
      },
    }))),
  },

  payments: {
    getAll: async () => response((await queryForList("/payments")).map(mapPayment)),
    create: async (data) => response(mapPayment(await request("/payments", {
      method: "POST",
      body: {
        rentalId: numberValue(data.rentalId, "Le contrat de location"),
        amount: numberValue(data.amount, "Le montant"),
        paymentMethod: paymentMethodToBackend(data.paymentMethod),
        reference: data.reference || undefined,
        date: data.date || data.paymentDate || new Date().toISOString().slice(0, 10),
      },
    }))),
  },

  expenses: {
    getAll: async () => response((await request("/expenses")).map(mapExpense)),
    create: async (data) => response(mapExpense(await request("/expenses", {
      method: "POST",
      body: {
        amount: numberValue(data.amount, "Le montant"),
        category: data.category,
        date: data.date,
      },
    }))),
    update: async (id, data) => response(mapExpense(await request(`/expenses/${id}`, {
      method: "PATCH",
      body: {
        ...(data.amount !== undefined ? { amount: numberValue(data.amount, "Le montant") } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.date !== undefined ? { date: data.date } : {}),
      },
    }))),
    delete: async (id) => response(await request(`/expenses/${id}`, { method: "DELETE" })),
  },

  suppliers: {
    getAll: async () => response(await request("/suppliers")),
    create: async (data) => response(await request("/suppliers", {
      method: "POST",
      body: data,
    })),
    update: async (id, data) => response(await request(`/suppliers/${id}`, {
      method: "PATCH",
      body: data,
    })),
    delete: async (id) => response(await request(`/suppliers/${id}`, { method: "DELETE" })),
  },

  dashboard: {
    getMetrics: async () => {
      const [summary, vehiclesRaw, reservationsRaw, rentalsRaw, paymentsRaw, clientsRaw] = await Promise.all([
        request("/dashboard"),
        request("/vehicles"),
        queryForList("/reservations"),
        queryForList("/rentals"),
        queryForList("/payments"),
        request("/clients"),
      ]);
      const user = JSON.parse(localStorage.getItem("current_user") || "null");
      const expensesRaw = ["ADMIN", "ADMINISTRATEUR"].includes(user?.role)
        ? await request("/expenses")
        : [];
      const vehicles = vehiclesRaw.map(mapVehicle);
      const reservations = reservationsRaw.map(mapReservation);
      const rentals = rentalsRaw.map(mapRental);
      const payments = paymentsRaw.map(mapPayment);
      const expenses = expensesRaw.map(mapExpense);
      const clients = clientsRaw.map(mapClient);
      const clientById = new Map(clients.map((client) => [client.id, client]));
      const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
      const totalRevenue = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
      const activeRentals = rentals.filter((rental) => rental.status === "EN_COURS").length;
      // Regroupe les contrats selon leur date de début, puis prépare les douze derniers mois.
      const rentalCountsByMonth = new Map();
      for (const rental of rentals) {
        const date = String(rental.startDate || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(date)) {
          rentalCountsByMonth.set(date, (rentalCountsByMonth.get(date) || 0) + 1);
        }
      }
      const currentMonth = new Date();
      const rentalsByPeriod = Array.from({ length: 12 }, (_, index) => {
        const monthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 11 + index, 1);
        const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
        return {
          period: new Intl.DateTimeFormat("fr-FR", { month: "short", year: "2-digit" }).format(monthDate),
          count: rentalCountsByMonth.get(key) || 0,
        };
      });
      const monthly = new Map();
      for (const entry of [...payments, ...expenses]) {
        const date = String(entry.paymentDate || entry.date || "").slice(0, 7);
        if (!/^\d{4}-\d{2}$/.test(date)) continue;
        const item = monthly.get(date) || { month: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(new Date(`${date}-01`)), ca: 0, depenses: 0 };
        if (entry.paymentDate) item.ca += Number(entry.amount || 0);
        else item.depenses += Number(entry.amount || 0);
        monthly.set(date, item);
      }
      return response({
        metrics: {
          totalVehicles: summary.countVehicles,
          availableVehicles: summary.availableVehicles,
          rentedVehicles: vehicles.filter((vehicle) => vehicle.status === "LOUE").length,
          totalClients: summary.countClients,
          totalReservations: reservations.length,
          activeRentals,
          totalRevenue,
          totalExpenses,
          estimatedProfit: totalRevenue - totalExpenses,
        },
        charts: {
          monthlyRevenue: [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([, item]) => item),
          rentalsByPeriod,
        },
        alerts: vehicles
          .filter((vehicle) => vehicle.status === "EN_MAINTENANCE" || ["En révision", "Moyen"].includes(vehicle.condition))
          .map((vehicle) => ({
            id: vehicle.id,
            plateNumber: vehicle.plateNumber,
            model: `${vehicle.brand} ${vehicle.model}`,
            status: vehicle.status,
            condition: vehicle.condition,
            message: vehicle.status === "EN_MAINTENANCE"
              ? "Véhicule actuellement immobilisé en atelier mécanique."
              : "État technique à surveiller avant prochaine location.",
          })),
        recentRentals: rentals.slice(0, 5).map((rental) => ({
          ...rental,
          clientName: clientById.get(rental.clientId)?.name
            || [clientById.get(rental.clientId)?.firstName, clientById.get(rental.clientId)?.lastName].filter(Boolean).join(" ")
            || "Inconnu",
          vehicleName: vehicleById.has(rental.vehicleId)
            ? `${vehicleById.get(rental.vehicleId).brand} ${vehicleById.get(rental.vehicleId).model} (${vehicleById.get(rental.vehicleId).plateNumber})`
            : "Véhicule",
        })),
        recentReservations: reservations.slice(0, 5).map((reservationItem) => ({
          ...reservationItem,
          clientName: [clientById.get(reservationItem.clientId)?.firstName, clientById.get(reservationItem.clientId)?.lastName].filter(Boolean).join(" ") || "Inconnu",
          vehicleName: vehicleById.has(reservationItem.vehicleId)
            ? `${vehicleById.get(reservationItem.vehicleId).brand} ${vehicleById.get(reservationItem.vehicleId).model}`
            : "Véhicule",
        })),
      });
    },
  },

  reports: {
    getSummary: async ({ from = "", to = "" } = {}) => {
      const query = {};
      if (from) query.from = from;
      if (to) query.to = to;
      return response(await request("/reports", { query }));
    },
  },

  activityLogs: {
    getAll: async () =>
      response((await queryForList("/activity-logs")).map(normalizeActivityLog)),
  },
};

export { ApiError };
export default api;
