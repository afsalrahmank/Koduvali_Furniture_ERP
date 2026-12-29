"use client";

import { DEMO_MODE } from '@/lib/demo/config';
import { VehicleListCard } from "./components/VehicleListCard";
import { WhatsAppMessageCard } from "./components/WhatsAppMessageCard";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import { useSettingsContext } from "../context/SettingsContext";
import { useAuthContext } from "@/context/AuthContext";
import {
  SlidersHorizontal,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Info,
  Upload,
  Loader2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Switcher1 from "@/components/Switcher1";
import StatusModal from "@/components/StatusModal";
import { SketchPicker, ColorResult } from "react-color";
import { InvoicePreview } from "./components/InvoicePreview";
import { TemplateId, InvoiceTemplateProps } from "./templates";
import {
  saveInvoiceSettings,
  InvoiceSettingsRequest,
} from "./services/invoiceSettingsApi";
import {
  getInvoiceNumberSettings,
  createInvoiceNumberSettings,
  updateInvoiceNumberSettings,
  InvoiceNumberSettingsRequest,
} from "./services/invoiceNumberSettingsApi";
import {
  fileToBase64,
  savePrintSettings,
  mapTextSizeToApi
} from "./services/printSettingsApi";

const cardBase =
  "w-full bg-white rounded-[20px] p-6 flex flex-col gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

const generalToggles = [
  {
    key: "saleTypes",
    title: "Sale Types",
    description: "Description about the feature if needed",
  },
  {
    key: "salesPerson",
    title: "Sales Person Option",
    description:
      "Kindly turn on if you need a sales person field in the sales.",
  },
  {
    key: "reference",
    title: "Reference Option",
    description: "Kindly turn on if you need a reference field in the sales.",
  },
  {
    key: "taxInclusive",
    title: "Tax inclusive",
    description: "Turn on if the rate declared is not tax inclusive",
  },
  {
    key: "createReturn",
    title: "Create return",
    description: "Description to identify what is it",
  },
  {
    key: "saleNote",
    title: "Sale Note",
    description: "Description to identify what is it",
  },
];

const taxToggles = [
  {
    key: "discountBefore",
    title: "Discount and Adjustment – Before Tax",
    description: "final price of each item after all adjustments and discount.",
  },
  {
    key: "discountAfter",
    title: "Discount and Adjustment – After Tax",
    description: "final price of each item after all adjustments and discount.",
  },
  {
    key: "freightAmount",
    title: "Freight amount",
    description:
      "if shipping charge is applicable and need that option to enter such enable this",
  },
  {
    key: "returnRef",
    title: "Return ref option",
    description: "Description to identify what is it",
  },
];

const basePaymentMethods = ["UPI", "Card", "Cash", "Cheque", "BNPL"];

export default function InvoiceOptionsPage() {
  const { isInitialized } = useAuthContext();
  const {
    invoiceSettings,
    printSettings: contextPrintSettings,
    paymentMethodSettings,
    isLoading: settingsLoading,
    refreshSettings,
  } = useSettingsContext();

  const [states, setStates] = useState<Record<string, boolean>>(
    [...generalToggles, ...taxToggles].reduce(
      (acc, curr) => ({ ...acc, [curr.key]: false }),
      {}
    )
  );

  const [saleTypes, setSaleTypes] = useState<
    { id: string; label: string; checked: boolean }[]
  >([
    { id: "general", label: "General", checked: true },
    { id: "type1", label: "Type 1", checked: true },
    { id: "type2", label: "Type 2", checked: true },
    { id: "type3", label: "Type 3", checked: true },
    { id: "type4", label: "Type 4", checked: true },
    { id: "type5", label: "Type 5", checked: true },
  ]);
  const [defaultTypeId, setDefaultTypeId] = useState("general");
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editingTypeValue, setEditingTypeValue] = useState<string>("");
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [formatMode, setFormatMode] = useState<"manual" | "auto">("auto");
  const [formatPrefix, setFormatPrefix] = useState("");
  const [formatStart, setFormatStart] = useState("1");
  const [formatMinDigits, setFormatMinDigits] = useState("4");
  const [formatSuffix, setFormatSuffix] = useState("");
  const [isSavingFormat, setIsSavingFormat] = useState(false);
  const [invoiceFormatExists, setInvoiceFormatExists] = useState(false);
  const [showGstType, setShowGstType] = useState<boolean>(true);
  const [gstType, setGstType] = useState<"state" | "central">("state");
  const [showGstPercent, setShowGstPercent] = useState<boolean>(true);
  const [gstPercent, setGstPercent] = useState<number>(0);
  const [gstDropdownOpen, setGstDropdownOpen] = useState(false);
  const [customGstInput, setCustomGstInput] = useState("");
  const gstDropdownRef = useRef<HTMLDivElement | null>(null);
  const gstOptions = [0, 5, 12, 18, 28];
  const [estimatePercent, setEstimatePercent] = useState<number>(0);
  // Missing API fields - will be added to UI later or use defaults
  const [showBeforeTax, setShowBeforeTax] = useState<boolean>(true);
  const [showAfterTax, setShowAfterTax] = useState<boolean>(true);
  const [enableBeforeTaxDiscount1, setEnableBeforeTaxDiscount1] =
    useState<boolean>(false);
  const [enableBeforeTaxDiscount2, setEnableBeforeTaxDiscount2] =
    useState<boolean>(false);
  const [enableBeforeTaxAdjustment, setEnableBeforeTaxAdjustment] =
    useState<boolean>(false);
  const [enableBeforeTaxAddition, setEnableBeforeTaxAddition] =
    useState<boolean>(false);
  const [enableAfterTaxDiscount1, setEnableAfterTaxDiscount1] =
    useState<boolean>(false);
  const [enableAfterTaxDiscount2, setEnableAfterTaxDiscount2] =
    useState<boolean>(false);
  const [enableAfterTaxAdjustment, setEnableAfterTaxAdjustment] =
    useState<boolean>(false);
  const [enableAfterTaxAddition, setEnableAfterTaxAddition] =
    useState<boolean>(false);
  const [enableInstantPurchase] = useState<boolean>(false);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([
    ...basePaymentMethods,
  ]);
  const [paymentSelection, setPaymentSelection] = useState<
    Record<string, boolean>
  >(
    [...basePaymentMethods].reduce(
      (acc, m) => ({ ...acc, [m]: m === "UPI" }),
      {}
    )
  );
  const [addMode, setAddMode] = useState(false);
  const [newPaymentValue, setNewPaymentValue] = useState("");
  const addInputRef = useRef<HTMLInputElement | null>(null);
  const endingNoteRef = useRef<HTMLDivElement | null>(null);
  const hasInitializedCompanyName = useRef(false);

  // Invoice Print Settings
  const [paperType, setPaperType] = useState<"regular" | "thermal">("regular");
  const [invoiceTypeIndex, setInvoiceTypeIndex] = useState(0);
  const [previewScale, setPreviewScale] = useState(0.55);

  const invoiceTypes = [
    "Type 0",
    "Type 1",
    "Type 2",
    "Type 3",
    "Type 4",
    "Type 5",
    "Type 6",
  ];
  const templateIds: TemplateId[] = [
    "template0",
    "template1",
    "template2",
    "template3",
    "template4",
    "template5",
    "template6",
  ];

  const thermalInvoiceTypes = ["Theme 1", "Theme 2", "Theme 3", "Theme 4"];
  const thermalTemplateIds: TemplateId[] = [
    "thermalTemplate1",
    "thermalTemplate2",
    "thermalTemplate3",
    "thermalTemplate4",
  ];

  const activeInvoiceTypes = paperType === "thermal" ? thermalInvoiceTypes : invoiceTypes;
  const activeTemplateIds = paperType === "thermal" ? thermalTemplateIds : templateIds;
  
  // Safe bounds check in case switching paperTypes
  const safeInvoiceTypeIndex = invoiceTypeIndex < activeTemplateIds.length ? invoiceTypeIndex : 0;
  const selectedTemplate = activeTemplateIds[safeInvoiceTypeIndex] || activeTemplateIds[0];

  const [primaryColor, setPrimaryColor] = useState("#00C0E8");
  const [hexCode, setHexCode] = useState("#00C0E8");
  const [showColorPicker, setShowColorPicker] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement | null>(null);
  const colorPalette = [
    "#FF383C", // Red
    "#FF8D28", // Orange
    "#FFCC00", // Yellow
    "#34C759", // Light Green
    "#00C3D0", // Teal
    "#00C0E8", // Light Blue
    "#0088FF", // Blue
    "#6155F5", // Purple
    "#FF2D55", // Magenta
    "#AC7F5E", // Brown
    "#000000", // Black
    "#D9D9D9", // Light Gray
  ];
  const [makeRegularDefault, setMakeRegularDefault] = useState(false);
  const [paperSize, setPaperSize] = useState("A4");
  const [thermalPaperSize, setThermalPaperSize] = useState("80mm");
  const [customThermalWidth, setCustomThermalWidth] = useState("");
  const [paperOrientation, setPaperOrientation] = useState("portrait");
  const [invoiceTextSize, setInvoiceTextSize] = useState("medium");
  const [extraSpaceTop, setExtraSpaceTop] = useState(0);
  const [companyName, setCompanyName] = useState("");
  const [companyNameSize, setCompanyNameSize] = useState("medium");
  const [companyNamePosition, setCompanyNamePosition] =
    useState<string>("center");
  const [companyLogo, setCompanyLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyGstin, setCompanyGstin] = useState("");
  const [endingNote, setEndingNote] = useState("");
  
  // Bank Details
  const [bankDetailsToggle, setBankDetailsToggle] = useState(false);
  const [bankName, setBankName] = useState("");
  const [bankAccName, setBankAccName] = useState("");
  const [bankAccNo, setBankAccNo] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [printSettings, setPrintSettings] = useState({
    companyName: false,
    companyLogo: false,
    companyAddress: false,
    companyPhone: false,
    companyEmail: false,
    companyGstin: false,
    endingNote: false,
  });
  const [printTableColumns, setPrintTableColumns] = useState<
    Record<string, boolean>
  >({
    itemName: true,
    itemCode: true,
    barcode: true,
    hsn: true,
    unit: true,
    qty: true,
    rate: true,
    sRate: true,
    mrp: true,
    estAmount: true,
    discountPct: true,
    discountAmount: true,
    adjustment: true,
    taxPct: true,
    totalAmount: false,
  });

  type SalesColumn = {
    key: string;
    label: string;
    checked: boolean;
    info?: boolean;
    disabled?: boolean;
  };

  const [salesColumns, setSalesColumns] = useState<SalesColumn[]>([
    { key: "itemName", label: "Item name", checked: true, info: true },
    { key: "itemCode", label: "Item code", checked: true, info: true },
    { key: "barcode", label: "Barcode", checked: true, info: true },
    { key: "hsn", label: "HSN Code", checked: true, info: true },
    { key: "unit", label: "Unit", checked: true, info: true },
    { key: "qty", label: "Quantity", checked: true, info: true },
    { key: "rate", label: "Rate", checked: true, info: true },
    { key: "sRate", label: "S. Rate", checked: true, info: true },
    { key: "mrp", label: "MRP", checked: true, info: true },
    { key: "estAmount", label: "Est. Amount", checked: true, info: true },
    { key: "discountPct", label: "Discount %", checked: true, info: true },
    {
      key: "discountAmount",
      label: "Discount Amount",
      checked: true,
      info: true,
    },
    { key: "adjustment", label: "Adjustment", checked: true, info: true },
    { key: "taxPct", label: "Tax %", checked: true, info: true },
    {
      key: "totalAmount",
      label: "Total Amount",
      checked: false,
      info: true,
    },
  ]);

  // Modal state
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "success" | "error";
    message: string;
  }>({
    isOpen: false,
    type: "success",
    message: "",
  });

  // Error message for column selection limit
  const [columnLimitError, setColumnLimitError] = useState<string>("");

  // Track the order in which Invoice Table Columns are checked
  const [printTableColumnOrder, setPrintTableColumnOrder] = useState<string[]>(
    []
  );

  // Save loading state
  const [isSaving, setIsSaving] = useState(false);

  // Track the order in which columns are checked
  const [checkedColumnOrder, setCheckedColumnOrder] = useState<string[]>([]);

  // Close color picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        colorPickerRef.current &&
        !colorPickerRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest("[data-color-wheel]")
      ) {
        setShowColorPicker(false);
      }
    };

    if (showColorPicker) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [showColorPicker]);

  // Auto-scroll to ending note input when toggle is turned on
  useEffect(() => {
    if (printSettings.endingNote && endingNoteRef.current) {
      // Small delay to ensure the element is rendered
      setTimeout(() => {
        endingNoteRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "nearest",
        });
      }, 100);
    }
  }, [printSettings.endingNote]);

  // Click outside handler for GST dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        gstDropdownRef.current &&
        !gstDropdownRef.current.contains(event.target as Node)
      ) {
        setGstDropdownOpen(false);
      }
    };

    if (gstDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [gstDropdownOpen]);

  // Load settings from context on mount
  useEffect(() => {
    if (
      !isInitialized ||
      settingsLoading ||
      !invoiceSettings ||
      !contextPrintSettings ||
      !paymentMethodSettings
    ) {
      return;
    }

    // Debug: Print API response 
    console.log('=== INVOICE SETTINGS API RESPONSE ===');
    console.log('invoiceSettings:', JSON.stringify(invoiceSettings, null, 2));
    console.log('printSettings:', JSON.stringify(contextPrintSettings, null, 2));
    console.log('paymentMethodSettings:', JSON.stringify(paymentMethodSettings, null, 2));
    console.log('=====================================');

    // Map invoice settings to UI state
    if (invoiceSettings) {
      // Map toggles
      setStates((prev) => ({
        ...prev,
        saleTypes: invoiceSettings.invoiceEnableType ?? false,
        reference: invoiceSettings.invoiceEnableReference ?? false,
        salesPerson: invoiceSettings.invoiceEnableSalesman ?? false,
        taxInclusive: invoiceSettings.invoiceTaxInclusive ?? false,
        createReturn: invoiceSettings.invoiceEnableReturnOption ?? false,
        saleNote: invoiceSettings.invoiceEnableSaleNote ?? false,
        freightAmount: invoiceSettings.invoiceEnableFreightAmount ?? false,
        returnRef: invoiceSettings.invoiceEnableReturnRef ?? false,
      }));

      // Map sale types - types in customTypeNames are checked with custom labels
      if (invoiceSettings.invoiceEnableType) {
        const customTypes = invoiceSettings.customTypeNames || {};
        // Start with fixed structure - all unchecked except general
        const fixedTypes = [
          { id: "general", label: "General", checked: true },
          { id: "type1", label: "Type 1", checked: false },
          { id: "type2", label: "Type 2", checked: false },
          { id: "type3", label: "Type 3", checked: false },
          { id: "type4", label: "Type 4", checked: false },
          { id: "type5", label: "Type 5", checked: false },
        ];
        // Update types: if in customTypeNames, mark as checked and use custom label
        const mappedTypes = fixedTypes.map((type) => {
          if (type.id === "general") {
            return type; // General is always checked
          }
          if (customTypes[type.id]) {
            // Type is in API, so it's checked with custom label
            return { ...type, checked: true, label: customTypes[type.id] };
          }
          // Type not in API, so it's unchecked with default label
          return type;
        });
        setSaleTypes(mappedTypes);
        setDefaultTypeId(invoiceSettings.invoiceDefaultType || "general");
      }

      // Map GST and estimate
      if (invoiceSettings.showGstType !== undefined) {
        setShowGstType(invoiceSettings.showGstType);
      }
      if (invoiceSettings.invoiceGstType) {
        setGstType(invoiceSettings.invoiceGstType);
      }
      if (invoiceSettings.showGstPercent !== undefined) {
        setShowGstPercent(invoiceSettings.showGstPercent);
      }
      if (invoiceSettings.invoiceGstPercent) {
        setGstPercent(parseFloat(invoiceSettings.invoiceGstPercent as string) || 0);
      }
      if (invoiceSettings.invoiceEstimatePercent) {
        setEstimatePercent(
          parseFloat(invoiceSettings.invoiceEstimatePercent) || 0
        );
      }

      // Map show before/after tax
      if (invoiceSettings.invoiceShowBeforeTax !== undefined) {
        setShowBeforeTax(invoiceSettings.invoiceShowBeforeTax);
      }
      if (invoiceSettings.invoiceShowAfterTax !== undefined) {
        setShowAfterTax(invoiceSettings.invoiceShowAfterTax);
      }

      // Map before tax settings
      setEnableBeforeTaxDiscount1(
        invoiceSettings.invoiceEnableBeforeTaxDiscount1 ?? false
      );
      setEnableBeforeTaxDiscount2(
        invoiceSettings.invoiceEnableBeforeTaxDiscount2 ?? false
      );
      setEnableBeforeTaxAdjustment(
        invoiceSettings.invoiceEnableBeforeTaxAdjustment ?? false
      );
      setEnableBeforeTaxAddition(
        invoiceSettings.invoiceEnableBeforeTaxAddition ?? false
      );

      // Map after tax settings
      setEnableAfterTaxDiscount1(
        invoiceSettings.invoiceEnableAfterTaxDiscount1 ?? false
      );
      setEnableAfterTaxDiscount2(
        invoiceSettings.invoiceEnableAfterTaxDiscount2 ?? false
      );
      setEnableAfterTaxAdjustment(
        invoiceSettings.invoiceEnableAfterTaxAdjustment ?? false
      );
      setEnableAfterTaxAddition(
        invoiceSettings.invoiceEnableAfterTaxAddition ?? false
      );

      // Set parent toggles based on showBeforeTax/showAfterTax
      setStates((prev) => ({
        ...prev,
        discountBefore: invoiceSettings.invoiceShowBeforeTax ?? false,
        discountAfter: invoiceSettings.invoiceShowAfterTax ?? false,
      }));

      // Load company information from invoiceSettings
      // Only set on initial load to avoid overwriting user input
      if (
        invoiceSettings.saleInvoicePrintCompanyName !== undefined &&
        invoiceSettings.saleInvoicePrintCompanyName !== null &&
        !hasInitializedCompanyName.current
      ) {
        setCompanyName(invoiceSettings.saleInvoicePrintCompanyName);
        hasInitializedCompanyName.current = true;
      }

      if (invoiceSettings.saleInvoicePrintCompanyLogo !== undefined) {
        if (invoiceSettings.saleInvoicePrintCompanyLogo) {
          const logoData = invoiceSettings.saleInvoicePrintCompanyLogo.startsWith(
            "data:"
          )
            ? invoiceSettings.saleInvoicePrintCompanyLogo
            : `data:image/png;base64,${invoiceSettings.saleInvoicePrintCompanyLogo}`;
          setLogoPreview(logoData);
        } else {
          setLogoPreview(null);
        }
      }

      if (invoiceSettings.saleInvoicePrintCompanyAddress !== undefined) {
        setCompanyAddress(invoiceSettings.saleInvoicePrintCompanyAddress || "");
      }
      if (invoiceSettings.saleInvoicePrintCompanyEmail !== undefined) {
        setCompanyEmail(invoiceSettings.saleInvoicePrintCompanyEmail || "");
      }
      if (invoiceSettings.saleInvoicePrintCompanyPhone !== undefined) {
        setCompanyPhone(invoiceSettings.saleInvoicePrintCompanyPhone || "");
      }
      if (invoiceSettings.saleInvoicePrintCompanyGstNumber !== undefined) {
        setCompanyGstin(invoiceSettings.saleInvoicePrintCompanyGstNumber || "");
      }

      setPrintSettings((prev) => ({
        ...prev,
        companyName: invoiceSettings.saleInvoiceShowCompanyName ?? prev.companyName,
        companyLogo: invoiceSettings.saleInvoiceShowCompanyLogo ?? prev.companyLogo,
        companyAddress: invoiceSettings.saleInvoiceShowCompanyAddress ?? prev.companyAddress,
        companyEmail: invoiceSettings.saleInvoiceShowCompanyEmail ?? prev.companyEmail,
        companyPhone: invoiceSettings.saleInvoiceShowCompanyPhone ?? prev.companyPhone,
        companyGstin: invoiceSettings.saleInvoiceShowCompanyGstNumber ?? prev.companyGstin,
      }));

      // Load ending note from API
      if (invoiceSettings.invoiceEndingNote) {
        setEndingNote(invoiceSettings.invoiceEndingNote);
        setPrintSettings((prev) => ({ ...prev, endingNote: true }));
      }
    }

    // Map print settings (fallback to contextPrintSettings if not in invoiceSettings)
    if (contextPrintSettings) {
      // Only load from contextPrintSettings if not already loaded from invoiceSettings
      if (
        contextPrintSettings.printCompanyName &&
        !hasInitializedCompanyName.current
      ) {
        setCompanyName(contextPrintSettings.printCompanyName);
        hasInitializedCompanyName.current = true;
      }
      if (contextPrintSettings.printCompanyLogo && !logoPreview) {
        // Logo is base64 string, use directly as preview
        // If it's a data URL, use it directly; otherwise prepend data URL prefix
        const logoData = contextPrintSettings.printCompanyLogo.startsWith(
          "data:"
        )
          ? contextPrintSettings.printCompanyLogo
          : `data:image/png;base64,${contextPrintSettings.printCompanyLogo}`;
        setLogoPreview(logoData);
      }
      if (contextPrintSettings.printCompanyAddress && !companyAddress) {
        setCompanyAddress(contextPrintSettings.printCompanyAddress);
      }
      if (contextPrintSettings.printCompanyEmail && !companyEmail) {
        setCompanyEmail(contextPrintSettings.printCompanyEmail);
      }
      if (contextPrintSettings.printCompanyPhone && !companyPhone) {
        setCompanyPhone(contextPrintSettings.printCompanyPhone);
      }
      if (contextPrintSettings.printCompanyGstNumber && !companyGstin) {
        setCompanyGstin(contextPrintSettings.printCompanyGstNumber);
      }
      if (contextPrintSettings.printPaperSize) {
        if (invoiceSettings?.invoicePaperType === "thermal") {
          if (["58mm", "80mm", "100mm"].includes(contextPrintSettings.printPaperSize)) {
            setThermalPaperSize(contextPrintSettings.printPaperSize);
          } else {
            setThermalPaperSize("custom");
            setCustomThermalWidth(contextPrintSettings.printPaperSize);
          }
        } else {
          setPaperSize(contextPrintSettings.printPaperSize);
        }
      }
      if (contextPrintSettings.printOrientation) {
        setPaperOrientation(contextPrintSettings.printOrientation);
      }
      if (contextPrintSettings.printRegularPrinterDefault !== undefined) {
        setMakeRegularDefault(contextPrintSettings.printRegularPrinterDefault);
      }
      if (contextPrintSettings.bankDetails) {
        setBankName(contextPrintSettings.bankDetails.name || "");
        setBankAccName(contextPrintSettings.bankDetails.accHolderName || "");
        setBankAccNo(contextPrintSettings.bankDetails.accNo || "");
        setBankIfsc(contextPrintSettings.bankDetails.ifscCode || "");
        setBankDetailsToggle(
          !!(contextPrintSettings.bankDetails.name || contextPrintSettings.bankDetails.accNo)
        );
      }
      if (contextPrintSettings.printCompanyNameTextSize) {
        // Map API format to UI format
        const sizeMap: Record<string, string> = {
          very_small: "verySmall",
          small: "small",
          medium: "medium",
          large: "large",
          very_large: "veryLarge",
        };
        setCompanyNameSize(
          sizeMap[contextPrintSettings.printCompanyNameTextSize] || "medium"
        );
      }
      if (contextPrintSettings.printInvoiceTextSize) {
        const sizeMap: Record<string, string> = {
          very_small: "verySmall",
          small: "small",
          medium: "medium",
          large: "large",
          very_large: "veryLarge",
        };
        setInvoiceTextSize(
          sizeMap[contextPrintSettings.printInvoiceTextSize] || "medium"
        );
      }
    }

    // Map payment methods
    if (paymentMethodSettings) {
      setPaymentSelection((prev) => ({
        ...prev,
        UPI: paymentMethodSettings.paymentMethodEnableUPI ?? false,
        Card: paymentMethodSettings.paymentMethodEnableCard ?? false,
        Cash: paymentMethodSettings.paymentMethodEnableCash ?? false,
        Cheque: paymentMethodSettings.paymentMethodEnableCheque ?? false,
        BNPL: paymentMethodSettings.paymentMethodEnableBNPL ?? false,
      }));

      // Add custom payment methods
      if (
        paymentMethodSettings.paymentMethodCustomMethods &&
        paymentMethodSettings.paymentMethodCustomMethods.length > 0
      ) {
        const customMethods =
          paymentMethodSettings.paymentMethodCustomMethods.filter(
            (m) => !basePaymentMethods.includes(m)
          );
        if (customMethods.length > 0) {
          setPaymentMethods(() => [...basePaymentMethods, ...customMethods]);
          setPaymentSelection((prev) => {
            const updated = { ...prev };
            customMethods.forEach((method) => {
              updated[method] = true;
            });
            return updated;
          });
        }
      }
    }

    // Load sales invoice item column visibility and order
    if (invoiceSettings?.salesInvoiceItemColumnVisibility) {
      const columnVisibility =
        invoiceSettings.salesInvoiceItemColumnVisibility.columnVisibility || {};
      const columnOrder =
        invoiceSettings.salesInvoiceItemColumnVisibility.columnOrder || {};

      // Map API column keys to UI column keys (for API→UI conversion)
      const reverseColumnKeyMapping: { [key: string]: string } = {
        hsnCode: "hsn",
        discountPercent: "discountPct",
        estimateAmount: "estAmount",
        taxAmount: "taxPct",
        rateAfterDiscountAdjustment: "sRate",
      };

      // Map UI column keys to API column keys (for UI→API conversion)
      const forwardColumnKeyMapping: { [key: string]: string } = {
        hsn: "hsnCode",
        discountPct: "discountPercent",
        estAmount: "estimateAmount",
        taxPct: "taxAmount",
        sRate: "rateAfterDiscountAdjustment",
      };

      // Update salesColumns based on columnVisibility
      setSalesColumns((prev) => {
        const updated = prev.map((col) => {
          // Use forward mapping to convert UI key to API key for lookup
          const apiKey = forwardColumnKeyMapping[col.key] || col.key;
          const apiValue = columnVisibility[apiKey];
          const hasKey = apiKey in columnVisibility;
          const isVisible = hasKey ? apiValue : col.checked;

          return { ...col, checked: isVisible };
        });

        return updated;
      });

      // Reconstruct checkedColumnOrder from columnOrder
      // Sort positions and map API keys back to UI keys
      const orderedPositions = Object.keys(columnOrder)
        .map((pos) => parseInt(pos))
        .sort((a, b) => a - b);

      const uiOrder: string[] = [];
      const processedApiKeys = new Set<string>();

      orderedPositions.forEach((pos) => {
        const apiKey = columnOrder[pos.toString()];
        if (apiKey && columnVisibility[apiKey]) {
          processedApiKeys.add(apiKey);
          // Map API key back to UI key
          const uiKey = reverseColumnKeyMapping[apiKey] || apiKey;
          uiOrder.push(uiKey);
        }
      });

      // Also add any checked columns that weren't in the order (for backward compatibility)
      // Get all API keys that are visible but not in the order
      const allApiKeys = Object.keys(columnVisibility);
      const allCheckedColumns: string[] = [];
      allApiKeys.forEach((apiKey) => {
        if (columnVisibility[apiKey] && !processedApiKeys.has(apiKey)) {
          // Map API key back to UI key
          const uiKey = reverseColumnKeyMapping[apiKey] || apiKey;
          allCheckedColumns.push(uiKey);
        }
      });

      setCheckedColumnOrder([...uiOrder, ...allCheckedColumns]);
    }

    // Load invoicePrintTableColumns from API
    if (invoiceSettings?.invoicePrintTableColumns) {
      setPrintTableColumns(invoiceSettings.invoicePrintTableColumns);

      // Initialize order from the loaded columns (use the order they appear in the object)
      // Since objects maintain insertion order in modern JS, we can use Object.keys
      const loadedColumns = invoiceSettings.invoicePrintTableColumns;
      const checkedColumns = Object.keys(loadedColumns).filter(
        (key) => loadedColumns[key]
      );
      setPrintTableColumnOrder(checkedColumns);
    }

    // Load template settings from API
    if (invoiceSettings?.invoiceTemplate) {
      const templateIndex = templateIds.indexOf(invoiceSettings.invoiceTemplate as TemplateId);
      if (templateIndex >= 0) {
        setInvoiceTypeIndex(templateIndex);
      }
    }
    if (invoiceSettings?.invoicePrimaryColor) {
      setPrimaryColor(invoiceSettings.invoicePrimaryColor);
    }
    if (invoiceSettings?.invoicePaperType) {
      setPaperType(invoiceSettings.invoicePaperType as "regular" | "thermal");
    }
    if (invoiceSettings?.invoiceExtraSpaceTop !== undefined) {
      setExtraSpaceTop(invoiceSettings.invoiceExtraSpaceTop);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isInitialized,
    settingsLoading,
    invoiceSettings,
    contextPrintSettings,
    paymentMethodSettings,
  ]);

  // Load invoice format from API
  useEffect(() => {
    if (!isInitialized) return;

    const fetchInvoiceFormat = async () => {
      try {
        const response = await getInvoiceNumberSettings();

        // Check if format exists (if id is empty, it means no format was found)
        const formatExists = !!(response.id && response.id.trim() !== "");
        setInvoiceFormatExists(formatExists);

        // Map API response to UI state
        setFormatPrefix(response.prefix || "");
        setFormatStart(response.startNumber || "1");
        setFormatMinDigits(response.totalLength?.toString() || "4");
        setFormatSuffix(response.suffix || "");
        // Note: API doesn't have mode field, defaulting to "auto"
        setFormatMode("auto");
      } catch (error) {
        console.error("Failed to load invoice format:", error);
        // Use defaults if loading fails
        setInvoiceFormatExists(false);
      }
    };

    fetchInvoiceFormat();
  }, [isInitialized]);

  const handleColorChange = (color: ColorResult) => {
    setPrimaryColor(color.hex);
    setHexCode(color.hex);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.match(/^image\/(png|jpeg|jpg)$/)) {
      alert("Please upload a PNG or JPEG file");
      return;
    }

    // Validate file size (300KB = 300 * 1024 bytes)
    if (file.size > 300 * 1024) {
      alert("File size must be less than 300KB");
      return;
    }

    setCompanyLogo(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const addPaymentMethod = () => {
    const value = newPaymentValue.trim();
    if (!value) {
      setAddMode(false);
      setNewPaymentValue("");
      return;
    }
    if (paymentMethods.includes(value)) {
      setAddMode(false);
      setNewPaymentValue("");
      return;
    }
    setPaymentMethods((prev) => [...prev, value]);
    setPaymentSelection((prev) => ({ ...prev, [value]: true }));
    setNewPaymentValue("");
    setAddMode(false);
  };

  const toggleSaleColumn = (key: string) => {
    setSalesColumns((prev) => {
      const updated = prev.map((col) =>
        col.key === key && !col.disabled
          ? { ...col, checked: !col.checked }
          : col
      );

      // Track the order when a column is checked
      const column = updated.find((col) => col.key === key);
      if (column && !column.disabled) {
        if (column.checked) {
          // Add to order if not already present
          setCheckedColumnOrder((prevOrder) => {
            if (!prevOrder.includes(key)) {
              return [...prevOrder, key];
            }
            return prevOrder;
          });
        } else {
          // Remove from order when unchecked
          setCheckedColumnOrder((prevOrder) =>
            prevOrder.filter((k) => k !== key)
          );
        }
      }

      return updated;
    });
  };

  const handleSaveInvoiceFormat = async () => {
    setIsSavingFormat(true);
    try {
      // Only save if mode is auto (manual mode means user enters numbers manually)
      if (formatMode === "auto") {
        const invoiceNumberSettings: InvoiceNumberSettingsRequest = {
          prefix: formatPrefix,
          suffix: formatSuffix,
          totalLength: parseInt(formatMinDigits || "4", 10),
          startNumber: parseInt(formatStart || "1", 10),
          padWith: "0",
        };

        // Use POST if format doesn't exist, PUT if it does
        if (invoiceFormatExists) {
          console.log(
            "Updating invoice number format to /sales/invoice-number-settings...",
            invoiceNumberSettings
          );
          await updateInvoiceNumberSettings(invoiceNumberSettings);
          console.log("Invoice number format updated successfully");
        } else {
          console.log(
            "Creating invoice number format to /sales/invoice-number-settings...",
            invoiceNumberSettings
          );
          await createInvoiceNumberSettings(invoiceNumberSettings);
          console.log("Invoice number format created successfully");
          // Mark format as existing after creation
          setInvoiceFormatExists(true);
        }

        // Show success modal
        setModalState({
          isOpen: true,
          type: "success",
          message: "Invoice number format saved successfully!",
        });
      } else {
        // For manual mode, just show a message
        setModalState({
          isOpen: true,
          type: "success",
          message:
            "Manual entry mode selected. Invoice numbers will be entered manually.",
        });
      }

      // Close the modal
      setShowFormatModal(false);
    } catch (error) {
      console.error("Error saving invoice format:", error);
      // Show error modal
      setModalState({
        isOpen: true,
        type: "error",
        message: `Failed to save invoice format: ${error instanceof Error ? error.message : "Unknown error"
          }`,
      });
    } finally {
      setIsSavingFormat(false);
    }
  };

  const onToggle = (key: string) => {
    if (key === "discountBefore") {
      const newValue = !states[key];
      setStates((prev) => ({ ...prev, [key]: newValue }));

      // Sync showBeforeTax with parent toggle
      setShowBeforeTax(newValue);

      // Cascade to all before-tax child toggles
      if (newValue) {
        // Enable all before-tax child toggles
        setEnableBeforeTaxDiscount1(true);
        setEnableBeforeTaxDiscount2(true);
        setEnableBeforeTaxAdjustment(true);
        setEnableBeforeTaxAddition(true);
      } else {
        // Disable all before-tax child toggles
        setEnableBeforeTaxDiscount1(false);
        setEnableBeforeTaxDiscount2(false);
        setEnableBeforeTaxAdjustment(false);
        setEnableBeforeTaxAddition(false);
      }
    } else if (key === "discountAfter") {
      const newValue = !states[key];
      setStates((prev) => ({ ...prev, [key]: newValue }));

      // Sync showAfterTax with parent toggle
      setShowAfterTax(newValue);

      // Cascade to all after-tax child toggles
      if (newValue) {
        // Enable all after-tax child toggles
        setEnableAfterTaxDiscount1(true);
        setEnableAfterTaxDiscount2(true);
        setEnableAfterTaxAdjustment(true);
        setEnableAfterTaxAddition(true);
      } else {
        // Disable all after-tax child toggles
        setEnableAfterTaxDiscount1(false);
        setEnableAfterTaxDiscount2(false);
        setEnableAfterTaxAdjustment(false);
        setEnableAfterTaxAddition(false);
      }
    } else {
      // For other toggles, use existing behavior
      setStates((prev) => ({ ...prev, [key]: !prev[key] }));
    }
  };

  const toggleSaleType = (id: string) => {
    setSaleTypes((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      );

      // If the default was turned off, move default to the next checked item if available
      setDefaultTypeId((prevDefault) => {
        if (prevDefault !== id) return prevDefault;
        const nextChecked = updated.find((t) => t.checked);
        return nextChecked ? nextChecked.id : prevDefault;
      });

      return updated;
    });
  };

  const startEditingType = (id: string, currentLabel: string) => {
    setEditingTypeId(id);
    setEditingTypeValue(currentLabel);
  };

  const stopEditingType = () => {
    if (editingTypeId && editingTypeValue.trim()) {
      updateSaleTypeLabel(editingTypeId, editingTypeValue.trim());
    }
    setEditingTypeId(null);
    setEditingTypeValue("");
  };

  const updateSaleTypeLabel = (id: string, newLabel: string) => {
    setSaleTypes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, label: newLabel } : item))
    );
  };

  const selectDefaultType = (id: string) => {
    setSaleTypes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: true } : item))
    );
    setDefaultTypeId(id);
    setShowTypeDropdown(false);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      // Map sale types to customTypeNames format - only include checked types (excluding general)
      const customTypeNames: { [key: string]: string } = {};
      saleTypes.forEach((type) => {
        if (type.id !== "general" && type.checked) {
          customTypeNames[type.id] = type.label;
        }
      });

      // Map UI column keys to API column keys
      const columnKeyMapping: { [key: string]: string } = {
        hsn: "hsnCode",
        discountPct: "discountPercent",
        estAmount: "estimateAmount",
        taxPct: "taxAmount",
        sRate: "rateAfterDiscountAdjustment",
      };

      // Build columnOrder and columnVisibility
      // columnOrder uses the order in which user checked columns
      const columnOrder: { [key: string]: string } = {};
      const columnVisibility: { [key: string]: boolean } = {};

      // Set visibility for all columns from salesColumns
      salesColumns.forEach((col) => {
        // Map UI key to API key
        const apiKey = columnKeyMapping[col.key] || col.key;
        columnVisibility[apiKey] = col.checked;
      });

      // Build columnOrder based on the order user checked columns
      // Only include checked columns, in the order they were checked
      let position = 1;
      checkedColumnOrder.forEach((uiKey) => {
        // Map UI key to API key
        const apiKey = columnKeyMapping[uiKey] || uiKey;
        const uiColumn = salesColumns.find((col) => col.key === uiKey);

        // Include if the column is checked
        if (uiColumn && uiColumn.checked) {
          columnOrder[position.toString()] = apiKey;
          position++;
        }
      });

      // Determine if before/after tax discount and adjustment are enabled
      const invoiceEnableBeforeTaxDiscountAndAdjustment =
        enableBeforeTaxDiscount1 ||
        enableBeforeTaxDiscount2 ||
        enableBeforeTaxAdjustment;

      const invoiceEnableAfterTaxDiscountAndAdjustment =
        enableAfterTaxDiscount1 ||
        enableAfterTaxDiscount2 ||
        enableAfterTaxAdjustment;

      // Convert logo to base64 if file exists
      let logoBase64 = "";
      if (companyLogo) {
        logoBase64 = await fileToBase64(companyLogo);
      } else if (logoPreview) {
        // If logoPreview exists but no file, it's already base64 from API
        // Extract base64 string (remove data URL prefix)
        logoBase64 = logoPreview.replace(/^data:image\/[a-z]+;base64,/, "");
      }

      // Build flat request body matching invoice-settings.md structure
      const invoiceSettingsRequest: InvoiceSettingsRequest = {
        invoiceEnableType: states.saleTypes || false,
        invoiceDefaultType: defaultTypeId,
        customTypeNames: customTypeNames,
        invoiceEnableReference: states.reference || false,
        invoiceEnableSalesman: states.salesPerson || false,
        invoiceTaxInclusive: states.taxInclusive || false,
        invoiceShowBeforeTax: showBeforeTax,
        invoiceEnableBeforeTaxDiscount1: enableBeforeTaxDiscount1,
        invoiceEnableBeforeTaxDiscount2: enableBeforeTaxDiscount2,
        invoiceEnableBeforeTaxAdjustment: enableBeforeTaxAdjustment,
        invoiceEnableBeforeTaxAddition: enableBeforeTaxAddition,
        showGstType: showGstType,
        invoiceGstType: gstType,
        showGstPercent: showGstPercent,
        invoiceGstPercent: parseFloat(gstPercent.toFixed(2)),
        invoiceEstimatePercent: parseFloat(estimatePercent.toFixed(2)),
        invoiceShowAfterTax: showAfterTax,
        invoiceEnableAfterTaxDiscount1: enableAfterTaxDiscount1,
        invoiceEnableAfterTaxDiscount2: enableAfterTaxDiscount2,
        invoiceEnableAfterTaxAdjustment: enableAfterTaxAdjustment,
        invoiceEnableAfterTaxAddition: enableAfterTaxAddition,
        invoiceEnableFreightAmount: states.freightAmount || false,
        invoiceEnableSaleNote: states.saleNote || false,
        invoiceEnableReturnOption: states.createReturn || false,
        invoiceEnableInstantPurchase: enableInstantPurchase,
        invoiceEnableReturnRef: states.returnRef || false,
        invoiceEnableBeforeTaxDiscountAndAdjustment:
          invoiceEnableBeforeTaxDiscountAndAdjustment,
        invoiceEnableAfterTaxDiscountAndAdjustment:
          invoiceEnableAfterTaxDiscountAndAdjustment,
        invoiceMarginPercent: parseFloat(estimatePercent.toFixed(2)),
        salesInvoiceItemColumnVisibility: {
          columnOrder,
          columnVisibility,
        },
        paymentMethodEnableUPI: paymentSelection["UPI"] || false,
        paymentMethodEnableCard: paymentSelection["Card"] || false,
        paymentMethodEnableCash: paymentSelection["Cash"] || false,
        paymentMethodEnableCheque: paymentSelection["Cheque"] || false,
        paymentMethodEnableBNPL: paymentSelection["BNPL"] || false,
        paymentMethodCustomMethods: paymentMethods.filter(
          (m) => !basePaymentMethods.includes(m) && paymentSelection[m]
        ),
        invoiceTemplate: selectedTemplate,
        invoicePrimaryColor: primaryColor,
        invoicePaperType: paperType,
        invoiceExtraSpaceTop: extraSpaceTop,
        invoiceEndingNote: endingNote || "",
        invoicePrintTableColumns: printTableColumns,
        saleInvoicePrintCompanyName: companyName || undefined,
        saleInvoiceShowCompanyName: printSettings.companyName,
        saleInvoicePrintCompanyLogo: logoBase64 || undefined,
        saleInvoiceShowCompanyLogo: printSettings.companyLogo,
        saleInvoicePrintCompanyAddress: companyAddress || undefined,
        saleInvoiceShowCompanyAddress: printSettings.companyAddress,
        saleInvoicePrintCompanyEmail: companyEmail || undefined,
        saleInvoiceShowCompanyEmail: printSettings.companyEmail,
        saleInvoicePrintCompanyPhone: companyPhone || undefined,
        saleInvoiceShowCompanyPhone: printSettings.companyPhone,
        saleInvoicePrintCompanyGstNumber: companyGstin || undefined,
        saleInvoiceShowCompanyGstNumber: printSettings.companyGstin,
      };

      console.log(
        "Saving invoice settings to /settings/sale-invoice...",
        invoiceSettingsRequest
      );
      const response = await saveInvoiceSettings(invoiceSettingsRequest);
      console.log("Invoice settings saved successfully:", response);

      // Save print settings (including text sizes)
      const finalPaperSize = paperType === "thermal" 
        ? (thermalPaperSize === "custom" ? customThermalWidth : thermalPaperSize)
        : paperSize;
        
      const printSettingsRequest = {
        printCompanyName: companyName || "",
        printCompanyLogo: logoBase64 || "",
        printCompanyAddress: companyAddress || "",
        printCompanyEmail: companyEmail || "",
        printCompanyPhone: companyPhone || "",
        printCompanyGstNumber: companyGstin || "",
        printPaperSize: finalPaperSize as 'A4' | 'A5' | 'Letter' | string,
        printOrientation: paperOrientation as 'portrait' | 'landscape',
        printCompanyNameTextSize: mapTextSizeToApi(companyNameSize),
        printInvoiceTextSize: mapTextSizeToApi(invoiceTextSize),
        printRepeatHeader: true, // Default value
        printRegularPrinterDefault: makeRegularDefault,
        bankDetails: paperType === "thermal" ? {
          name: bankName,
          accHolderName: bankAccName,
          accNo: bankAccNo,
          ifscCode: bankIfsc,
        } : undefined,
      };

      console.log("Saving print settings to /settings/print...", printSettingsRequest);
      const printResponse = await savePrintSettings(printSettingsRequest);
      console.log("Print settings saved successfully:", printResponse);

      // Refresh settings from context to sync with backend
      await refreshSettings();

      // Show success modal
      setModalState({
        isOpen: true,
        type: "success",
        message: "Invoice settings saved successfully!",
      });
    } catch (error) {
      console.error("Error saving settings:", error);
      // Show error modal
      setModalState({
        isOpen: true,
        type: "error",
        message: `Failed to save settings: ${error instanceof Error ? error.message : "Unknown error"
          }`,
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Prepare preview settings
  // Build salesInvoiceItemColumnVisibility for preview
  const buildColumnVisibilityForPreview = () => {
    const columnKeyMapping: { [key: string]: string } = {
      hsn: "hsnCode",
      discountPct: "discountPercent",
      estAmount: "estimateAmount",
      taxPct: "taxAmount",
      sRate: "rateAfterDiscountAdjustment",
    };

    const apiColumns = [
      "barcode",
      "hsnCode",
      "mrp",
      "discountAmount",
      "discountPercent",
      "adjustment",
      "rateAfterDiscountAdjustment",
      "taxAmount",
      "profitAmount",
      "estimatePercent",
      "estimateAmount",
      "manufactureDate",
      "expiryDate",
    ];

    const previewColumnOrder: { [key: string]: string } = {};
    const previewColumnVisibility: { [key: string]: boolean } = {};

    // Set visibility for all API columns
    apiColumns.forEach((apiKey) => {
      const uiColumn = salesColumns.find(
        (col) => (columnKeyMapping[col.key] || col.key) === apiKey
      );
      previewColumnVisibility[apiKey] = uiColumn ? uiColumn.checked : false;
    });

    // Build columnOrder based on checkedColumnOrder
    let position = 1;
    checkedColumnOrder.forEach((uiKey) => {
      const apiKey = columnKeyMapping[uiKey] || uiKey;
      if (apiColumns.includes(apiKey)) {
        const uiColumn = salesColumns.find((col) => col.key === uiKey);
        if (uiColumn && uiColumn.checked) {
          previewColumnOrder[position.toString()] = apiKey;
          position++;
        }
      }
    });

    return {
      columnOrder: previewColumnOrder,
      columnVisibility: previewColumnVisibility,
    };
  };

  const previewSettings: InvoiceTemplateProps = {
    companyName: printSettings.companyName ? companyName : undefined,
    companyAddress: printSettings.companyAddress ? companyAddress : undefined,
    companyPhone: printSettings.companyPhone ? companyPhone : undefined,
    companyEmail: printSettings.companyEmail ? companyEmail : undefined,
    companyGstin: printSettings.companyGstin ? companyGstin : undefined,
    companyLogo: printSettings.companyLogo ? (logoPreview || undefined) : undefined,
    primaryColor,
    paperSize,
    thermalPaperSize: paperType === "thermal" ? (thermalPaperSize === "custom" ? customThermalWidth : thermalPaperSize) : undefined,
    orientation: paperOrientation as "portrait" | "landscape",
    invoiceTextSize,
    companyNameTextSize: companyNameSize,
    companyNamePosition: companyNamePosition,
    endingNote: printSettings.endingNote ? endingNote : undefined,
    paperType: paperType,
    extraSpaceTop: extraSpaceTop,
    bankDetails: paperType === "thermal" && bankDetailsToggle ? {
      name: bankName,
      accHolderName: bankAccName,
      accNo: bankAccNo,
      ifscCode: bankIfsc
    } : undefined,
    printTableColumns: printTableColumns,
    visibleColumns: (() => {
      // Use the order from printTableColumnOrder if available, otherwise use default order
      if (printTableColumnOrder.length > 0) {
        // Filter to only include checked columns and maintain order
        return printTableColumnOrder.filter((key) => printTableColumns[key]);
      }
      // Fallback to default order
      return Object.keys(printTableColumns).filter(
        (key) => printTableColumns[key]
      );
    })(),
    salesInvoiceItemColumnVisibility: buildColumnVisibilityForPreview(),
    // Sample data for preview
    invoiceNumber: "",
    invoiceDate: new Date().toLocaleDateString("en-GB"),
    customerName: "",
    customerAddress: "",
    items: [
      {
        itemName: "Sample Product",
        quantity: 2.0,
        rate: 150.0,
        amount: 300.0,
        itemCode: "CODE001",
        barcode: "123456789",
        hsnCode: "12345678",
        unit: "PCS",
        sRate: 140.0,
        mrp: 180.0,
        estAmount: 300.0,
        discountPct: 10.0,
        discountAmount: 30.0,
        adjustment: 0.0,
        taxPercent: 18.0,
      },
    ],
    subTotal: 300.0,
    adjustment: 0.0,
    total: 300.0,
    paymentMade: 0.0,
    balanceDue: 300.0,
    totalInWords: "Three Hundred Only",
  };

  return (
    <DashboardLayout>
      {settingsLoading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#4F46E5]" />
            <p
              className="text-[#64748B] text-sm"
              style={{ fontFamily: "DM Sans" }}
            >
              Loading settings...
            </p>
          </div>
        </div>
      )}
      <DashboardHeader />

      <div
        className={`flex flex-col ${settingsLoading ? "opacity-50 pointer-events-none" : ""
          }`}
      >
        {/* Breadcrumb */}
        <nav className="mb-0 text-sm" aria-label="Breadcrumb">
          <ol
            className="flex items-center gap-2 text-[#64748B]"
            style={{ fontFamily: "DM Sans" }}
          >
            <li>
              <Link
                href="/dashboard/settings"
                className="hover:text-[#4F46E5] transition-colors"
              >
                Settings
              </Link>
            </li>
            <li className="text-[#94A3B8]">/</li>
            <li className="text-[#1E293B] font-medium">Invoice Options</li>
          </ol>
        </nav>

        {/* Page Title + Actions */}
        <div className="mt-1 mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2
            className="text-[#1E293B]"
            style={{
              fontFamily: "DM Sans",
              fontWeight: 700,
              fontSize: "24px",
              lineHeight: "24px",
              letterSpacing: "-0.02em",
            }}
          >
            Invoice Options
          </h2>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="w-full sm:w-auto inline-flex items-center justify-center px-5 h-11 rounded-xl bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ fontFamily: "DM Sans" }}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Settings"
            )}
          </button>
        </div>

        {/* General + Tax & Additions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* General Card */}
          <div className={`${cardBase} gap-6`} style={{ minHeight: "520px" }}>
            <h3
              className="text-xl font-bold text-[#1E293B] tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans" }}
            >
              General
            </h3>

            {/* Invoice Number Format */}
            <div className="flex flex-col gap-3">
              <label
                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Invoice Number Format
              </label>
              <div className="flex items-center bg-[#F9FAFB] border border-[#F0F0F0] rounded-xl overflow-hidden relative h-[48px]">
                <input
                  type="text"
                  value={`${formatPrefix}${(() => {
                    const n = Math.max(
                      parseInt(formatStart || "0", 10) || 0,
                      0
                    );
                    const digits = Math.max(
                      parseInt(formatMinDigits || "1", 10) || 1,
                      1
                    );
                    return `${n}`.padStart(digits, "0");
                  })()}${formatSuffix}`}
                  readOnly
                  className="flex-1 bg-transparent px-4 py-3 text-[#94A3B8] placeholder:text-[#94A3B8] outline-none cursor-default"
                  style={{ fontFamily: "DM Sans" }}
                />
                <div className="h-full w-px bg-[#F0F0F0]" aria-hidden />
                <button
                  type="button"
                  className="px-4 py-3 text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
                  aria-label="Open invoice number format options"
                  onClick={() => setShowFormatModal(true)}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="flex flex-col gap-5">
              {generalToggles.map((item) => {
                const active = states[item.key];
                return (
                  <div key={item.key} className="flex flex-col gap-4">
                    <div className="flex items-start gap-4">
                      <Switcher1
                        checked={active}
                        onChange={() => onToggle(item.key)}
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <p
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {item.title}
                        </p>
                        <p
                          className="text-sm text-[#94A3B8]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Sale Types detail when enabled, immediately below its toggle */}
                    {item.key === "saleTypes" && (
                      <div
                        className={`ml-12 flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] ${active
                          ? "opacity-100 translate-y-0 max-h-[800px]"
                          : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                          }`}
                        aria-hidden={!active}
                      >
                        <div className="flex flex-col gap-2">
                          <h4
                            className="text-lg font-semibold text-[#1E293B] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                          >
                            Default Type
                          </h4>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setShowTypeDropdown((prev) => !prev)
                              }
                              className="flex w-full items-center justify-between bg-[#F9FAFB] text-[#1E293B] rounded-[16px] px-4 h-[56px] border border-transparent"
                            >
                              <span
                                className="text-lg"
                                style={{ fontFamily: "DM Sans" }}
                              >
                                {saleTypes.find((t) => t.id === defaultTypeId)
                                  ?.label || "Select"}
                              </span>
                              <ChevronDown className="w-5 h-5 text-[#64748B]" />
                            </button>

                            {showTypeDropdown && (
                              <div className="absolute z-10 mt-2 w-full rounded-[12px] border border-[#F0F0F0] bg-white shadow-sm">
                                {saleTypes
                                  .filter((t) => t.checked)
                                  .map((t) => (
                                    <button
                                      key={t.id}
                                      type="button"
                                      onClick={() => selectDefaultType(t.id)}
                                      className="flex w-full items-center justify-between px-4 py-2 hover:bg-[#F9FAFB] text-[#1E293B]"
                                      style={{ fontFamily: "DM Sans" }}
                                    >
                                      <span>{t.label}</span>
                                      {defaultTypeId === t.id && (
                                        <Check className="w-4 h-4 text-[#4F46E5]" />
                                      )}
                                    </button>
                                  ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col gap-3">
                          {saleTypes.map((st) => {
                            const isEditable = st.id !== "general";
                            const isEditing = editingTypeId === st.id;

                            return (
                              <div
                                key={st.id}
                                className="flex items-center gap-3"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleSaleType(st.id)}
                                  className="flex items-center gap-3 text-left flex-1"
                                >
                                  <span
                                    className={`flex items-center justify-center w-5 h-5 rounded-[5px] border ${st.checked
                                      ? "bg-[#4F46E5] border-[#4F46E5]"
                                      : "bg-white border-[#E0E0E0]"
                                      }`}
                                  >
                                    {st.checked && (
                                      <Check className="w-3.5 h-3.5 text-white" />
                                    )}
                                  </span>
                                  <div
                                    className="flex items-center gap-2 text-[#1E293B] flex-1"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    {isEditable && isEditing ? (
                                      <input
                                        type="text"
                                        value={editingTypeValue}
                                        onChange={(e) =>
                                          setEditingTypeValue(e.target.value)
                                        }
                                        onBlur={stopEditingType}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            stopEditingType();
                                          } else if (e.key === "Escape") {
                                            setEditingTypeId(null);
                                            setEditingTypeValue("");
                                          }
                                        }}
                                        className="text-base bg-transparent border-b border-[#4F46E5] outline-none focus:outline-none px-1 min-w-[100px]"
                                        style={{ fontFamily: "DM Sans" }}
                                        autoFocus
                                      />
                                    ) : (
                                      <>
                                        <span
                                          className={`text-base ${isEditable
                                            ? "cursor-text hover:text-[#4F46E5] transition-colors"
                                            : ""
                                            }`}
                                          onClick={(e) => {
                                            if (isEditable) {
                                              e.stopPropagation();
                                              startEditingType(st.id, st.label);
                                            }
                                          }}
                                        >
                                          {st.label}
                                        </span>
                                        {defaultTypeId === st.id && (
                                          <span className="text-sm text-[#94A3B8]">
                                            (Default)
                                          </span>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tax & Additions Card */}
          <div
            className="w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-8"
            style={{ minHeight: "520px" }}
          >
            <h3
              className="text-[17px] font-semibold text-[#000000] tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans", lineHeight: "16px" }}
            >
              Tax and Additions
            </h3>

            {/* Top toggles */}
            <div className="flex flex-col gap-8">
              {taxToggles.slice(0, 2).map((item) => {
                const active = states[item.key];
                const isDiscountBefore = item.key === "discountBefore";
                const isDiscountAfter = item.key === "discountAfter";

                return (
                  <div key={item.key} className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={active}
                        onChange={() => onToggle(item.key)}
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {item.title}
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Sub-toggles for Discount and Adjustment - Before Tax */}
                    {isDiscountBefore && active && (
                      <div className="ml-12 flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        {/* Discount 1 */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableBeforeTaxDiscount1}
                            onChange={() =>
                              setEnableBeforeTaxDiscount1((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Discount 1
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable this to add a discount field
                            </p>
                          </div>
                        </div>

                        {/* Discount 2 */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableBeforeTaxDiscount2}
                            onChange={() =>
                              setEnableBeforeTaxDiscount2((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Discount 2
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable this to add a discount field
                            </p>
                          </div>
                        </div>

                        {/* Adjustment */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableBeforeTaxAdjustment}
                            onChange={() =>
                              setEnableBeforeTaxAdjustment((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Adjustment
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable a field to apply an adjustment amount.
                            </p>
                          </div>
                        </div>

                        {/* Additions */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableBeforeTaxAddition}
                            onChange={() =>
                              setEnableBeforeTaxAddition((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Additions
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable a field to add extra charges.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Sub-toggles for Discount and Adjustment - After Tax */}
                    {isDiscountAfter && active && (
                      <div className="ml-12 flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        {/* Discount 1 */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableAfterTaxDiscount1}
                            onChange={() =>
                              setEnableAfterTaxDiscount1((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Discount 1
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable this to add a discount field
                            </p>
                          </div>
                        </div>

                        {/* Discount 2 */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableAfterTaxDiscount2}
                            onChange={() =>
                              setEnableAfterTaxDiscount2((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Discount 2
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable this to add a discount field
                            </p>
                          </div>
                        </div>

                        {/* Adjustment */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableAfterTaxAdjustment}
                            onChange={() =>
                              setEnableAfterTaxAdjustment((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Adjustment
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable a field to apply an adjustment amount.
                            </p>
                          </div>
                        </div>

                        {/* Additions */}
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={enableAfterTaxAddition}
                            onChange={() =>
                              setEnableAfterTaxAddition((prev) => !prev)
                            }
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Additions
                            </p>
                            <p
                              className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Enable a field to add extra charges.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* GST Type */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center w-full">
                  <p
                    className="text-[16px] font-semibold text-[#000000] leading-[21px]"
                    style={{ fontFamily: "DM Sans" }}
                  >
                    GST Type
                  </p>
                  <Switcher1
                    checked={showGstType}
                    onChange={() => setShowGstType(!showGstType)}
                  />
                </div>
                <p
                  className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  Instruction if exist
                </p>
              </div>

              <div className="flex items-start gap-4">
                {[
                  { key: "state", label: "State", sub: "SCGT + CGST" },
                  { key: "central", label: "Central", sub: "IGST" },
                ].map((opt) => {
                  const active = gstType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setGstType(opt.key as "state" | "central")}
                      className={`flex flex-col items-center justify-center px-5 py-3 gap-1 w-[120px] min-h-[60px] rounded-[12px] border ${active
                        ? "bg-[rgba(79,70,229,0.7)] border-[rgba(79,70,229,0.5)]"
                        : "border-[rgba(79,70,229,0.5)]"
                        }`}
                      style={{ fontFamily: "DM Sans" }}
                    >
                      <span
                        className={`text-[16px] font-semibold ${active ? "text-[#F6F7FB]" : "text-[#4F46E5]"
                          }`}
                      >
                        {opt.label}
                      </span>
                      <span
                        className={`w-full border-t border-dashed text-center text-[11px] font-medium pt-1 whitespace-nowrap ${active
                          ? "border-[#F6F7FB] text-[rgba(246,247,251,0.9)]"
                          : "border-[rgba(79,70,229,0.2)] text-[rgba(79,70,229,0.6)]"
                          }`}
                      >
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GST Percentage */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center w-full">
                <label
                  className="text-[16px] font-semibold text-[#0F172A] leading-[21px] tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans" }}
                >
                  GST Percentage
                </label>
                <Switcher1
                  checked={showGstPercent}
                  onChange={() => setShowGstPercent(!showGstPercent)}
                />
              </div>
              <div className="relative w-full" ref={gstDropdownRef}>
                <div
                  className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 pr-10 flex items-center justify-between cursor-pointer"
                  onClick={() => setGstDropdownOpen(!gstDropdownOpen)}
                >
                  <span className="text-[16px] text-[#1E293B]">
                    {gstPercent >= 0 ? `${gstPercent}%` : "Select GST %"}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#64748B] transition-transform ${gstDropdownOpen ? "rotate-180" : ""
                      }`}
                  />
                </div>

                {gstDropdownOpen && (
                  <div className="absolute top-[52px] left-0 w-full bg-white rounded-lg shadow-lg border border-[rgba(148,163,184,0.3)] overflow-hidden z-[9999]">
                    {gstOptions.map((option) => (
                      <div
                        key={option}
                        className="px-3 py-2 hover:bg-[rgba(217,217,217,0.16)] cursor-pointer"
                        onClick={() => {
                          setGstPercent(option);
                          setGstDropdownOpen(false);
                        }}
                      >
                        <span className="text-[#1E293B] text-sm">
                          {option}%
                        </span>
                      </div>
                    ))}
                    <div className="px-3 py-2 border-t border-[rgba(148,163,184,0.2)]">
                      <input
                        type="number"
                        placeholder="Custom %"
                        value={customGstInput}
                        onChange={(e) => setCustomGstInput(e.target.value)}
                        onWheel={(e) => e.currentTarget.blur()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && customGstInput) {
                            setGstPercent(parseFloat(customGstInput));
                            setCustomGstInput("");
                            setGstDropdownOpen(false);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full text-[#1E293B] text-sm outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom toggles */}
            <div className="flex flex-col gap-6">
              {taxToggles.slice(2).map((item) => {
                const active = states[item.key];
                return (
                  <div key={item.key} className="flex items-start gap-6">
                    <Switcher1
                      checked={active}
                      onChange={() => onToggle(item.key)}
                      size="sm"
                      className="mt-1"
                    />
                    <div className="flex-1 flex flex-col gap-2">
                      <p
                        className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        {item.title}
                      </p>
                      <p
                        className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Invoice Format Modal */}
        {showFormatModal && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30 px-4">
            <div className="w-full max-w-[470px] rounded-[32px] bg-white shadow-lg p-8 flex flex-col gap-8">
              <h3
                className="text-[24px] leading-6 font-bold text-[#1E293B] tracking-[-0.02em]"
                style={{ fontFamily: "DM Sans" }}
              >
                Custom Invoice Number
              </h3>

              {/* Mode */}
              <div
                className="flex flex-col gap-6"
                style={{ fontFamily: "DM Sans" }}
              >
                <label className="flex items-center gap-3 text-[#253858] text-[16px] leading-6 font-medium cursor-pointer">
                  <input
                    type="radio"
                    name="formatMode"
                    value="manual"
                    checked={formatMode === "manual"}
                    onChange={() => setFormatMode("manual")}
                    className="sr-only"
                  />
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "manual"
                      ? "border-[#059669]"
                      : "border-[#667085]"
                      }`}
                  >
                    {formatMode === "manual" && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                    )}
                  </span>
                  Manual Entry
                </label>
                <label className="flex items-center gap-3 text-[#344054] text-[16px] leading-6 font-medium cursor-pointer">
                  <input
                    type="radio"
                    name="formatMode"
                    value="auto"
                    checked={formatMode === "auto"}
                    onChange={() => setFormatMode("auto")}
                    className="sr-only"
                  />
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded-[10px] border transition-colors ${formatMode === "auto"
                      ? "border-[#059669]"
                      : "border-[#667085]"
                      }`}
                  >
                    {formatMode === "auto" && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                    )}
                  </span>
                  Auto-Generated Number
                </label>
              </div>

              <div className="relative" style={{ fontFamily: "DM Sans" }}>
                {/* Auto section with smooth collapse */}
                <div
                  className={`flex flex-col gap-6 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] ${formatMode === "auto"
                    ? "opacity-100 translate-y-0 max-h-[1200px]"
                    : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                    }`}
                >
                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                      Prefix
                    </label>
                    <input
                      type="text"
                      value={formatPrefix}
                      onChange={(e) => setFormatPrefix(e.target.value)}
                      placeholder="Enter the starting letters or numbers"
                      className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                      Start Number
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formatStart}
                      onChange={(e) => setFormatStart(e.target.value)}
                      placeholder="Enter beginning number for counting"
                      className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                      Minimum digit of numbers
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formatMinDigits}
                      onChange={(e) => setFormatMinDigits(e.target.value)}
                      placeholder="Enter minimum number of digits"
                      className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[16px] font-semibold text-[#1E293B] leading-[21px] tracking-[-0.02em]">
                      Suffix
                    </label>
                    <input
                      type="text"
                      value={formatSuffix}
                      onChange={(e) => setFormatSuffix(e.target.value)}
                      placeholder="Enter the ending letters or numbers"
                      className="w-full h-12 rounded-[14px] border border-transparent bg-[rgba(217,217,217,0.16)] px-4 text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                    />
                  </div>

                  <div className="text-[16px] leading-[21px] font-medium text-[#1E293B] text-center">
                    Invoice Format :{" "}
                    <span className="text-[#4F46E5] font-semibold">
                      {`${formatPrefix}${(() => {
                        const n = Math.max(
                          parseInt(formatStart || "0", 10) || 0,
                          0
                        );
                        const digits = Math.max(
                          parseInt(formatMinDigits || "1", 10) || 1,
                          1
                        );
                        const padded = `${n}`.padStart(digits, "0");
                        return padded;
                      })()}${formatSuffix}`}
                    </span>
                  </div>
                </div>

                {/* Manual message with smooth appear */}
                <div
                  className={`text-[16px] leading-[21px] font-medium text-[#1E293B] text-center transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] overflow-hidden ${formatMode === "manual"
                    ? "opacity-100 translate-y-0 max-h-40"
                    : "opacity-0 -translate-y-1 max-h-0 pointer-events-none"
                    }`}
                >
                  Manual entry selected. You will enter invoice numbers
                  manually.
                </div>
              </div>

              <div
                className="flex flex-col sm:flex-row sm:justify-center gap-4 pt-2"
                style={{ fontFamily: "DM Sans" }}
              >
                <button
                  type="button"
                  className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em]"
                  onClick={() => setShowFormatModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="w-full sm:w-auto px-12 h-10 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleSaveInvoiceFormat}
                  disabled={isSavingFormat}
                >
                  {isSavingFormat ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin inline" />
                      Saving...
                    </>
                  ) : (
                    "Submit"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Sales Table Columns */}
        <div className="mt-6 w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-9">
          <div className="flex flex-col gap-4">
            <h3
              className="text-[18px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
              style={{ fontFamily: "DM Sans" }}
            >
              Sales Table Columns
            </h3>
            <div
              className="grid gap-4"
              style={{
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              }}
            >
              {salesColumns.map((col) => (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleSaleColumn(col.key)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-[12px] text-left ${col.disabled
                    ? "opacity-60 cursor-not-allowed"
                    : "cursor-pointer hover:bg-[#F9FAFB]"
                    }`}
                  style={{ fontFamily: "DM Sans" }}
                  disabled={!!col.disabled}
                >
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded-[6px] border ${col.checked
                      ? "bg-[#4F46E5] border-[#4F46E5]"
                      : "bg-white border-[#E0E0E0]"
                      }`}
                  >
                    {col.checked && (
                      <Check className="w-3.5 h-3.5 text-white" />
                    )}
                  </span>
                  <span
                    className={`text-[14px] font-medium ${col.checked ? "text-[#1E293B]" : "text-[#94A3B8]"
                      }`}
                  >
                    {col.label}
                  </span>
                  {col.info && (
                    <span className="flex items-center justify-center w-4 h-4 rounded-full bg-[#94A3B8] text-[10px] italic text-white">
                      i
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Preview header only */}
          <div className="w-full border border-[#94A3B8]/60 rounded-2xl overflow-hidden">
            <div className="bg-[rgba(79,70,229,0.12)] h-14 px-4 flex items-center gap-6 text-[13px] text-[#1E293B]">
              {(() => {
                // Use checkedColumnOrder to determine display order
                const orderedColumns: string[] = [];

                // First, add columns in the order from checkedColumnOrder
                checkedColumnOrder.forEach((key) => {
                  const col = salesColumns.find((c) => c.key === key);
                  if (col && col.checked) {
                    orderedColumns.push(key);
                  }
                });

                // Also include any checked columns that aren't in checkedColumnOrder
                // (for edge cases like disabled columns or initial state)
                salesColumns.forEach((col) => {
                  if (col.checked && !orderedColumns.includes(col.key)) {
                    orderedColumns.push(col.key);
                  }
                });

                return orderedColumns.map((key) => {
                  const col = salesColumns.find((c) => c.key === key);
                  return col ? (
                    <span key={col.key} className="font-semibold">
                      {col.label}
                    </span>
                  ) : null;
                });
              })()}
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="mt-6 w-full bg-white rounded-[18px] p-8 flex flex-col gap-4">
          <h3
            className="text-[18px] font-semibold text-[#000000] leading-5 tracking-[-0.02em]"
            style={{ fontFamily: "DM Sans" }}
          >
            Payment Method
          </h3>
          <div className="flex flex-wrap gap-3">
            {paymentMethods.map((method) => {
              const active = paymentSelection[method];
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() =>
                    setPaymentSelection((prev) => ({
                      ...prev,
                      [method]: !prev[method],
                    }))
                  }
                  className={`relative inline-flex items-center h-[43px] rounded-[12px] text-[16px] font-semibold tracking-[-0.02em] transition-all duration-250 ease-in-out transform-gpu ${active
                    ? "pl-10 pr-3 border border-[#4F46E5] bg-[#6366F1] text-white shadow-[0_2px_6px_rgba(0,0,0,0.12)]"
                    : "px-4 border border-[#4F46E5]/50 text-[#4F46E5] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                    }`}
                  style={{ fontFamily: "DM Sans" }}
                  aria-label={`Payment method ${method}`}
                >
                  <span
                    className={`absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 rounded-full text-white transition-all duration-200 ease-out transform-gpu ${active
                      ? "opacity-100 scale-100 bg-white/20"
                      : "opacity-0 scale-75 bg-transparent"
                      }`}
                  >
                    <Check className="w-3.5 h-3.5 text-white" />
                  </span>
                  <span>{method}</span>
                </button>
              );
            })}
            {!addMode ? (
              <button
                type="button"
                onClick={() => {
                  setAddMode(true);
                  setTimeout(() => addInputRef.current?.focus(), 0);
                }}
                className="px-4 h-[43px] rounded-[12px] text-[16px] font-semibold tracking-[-0.02em] border border-dashed border-[#64748B] text-[#64748B] bg-transparent"
                style={{ fontFamily: "DM Sans" }}
                aria-label="Add payment method"
              >
                Add More
              </button>
            ) : (
              <input
                ref={addInputRef}
                type="text"
                value={newPaymentValue}
                onChange={(e) => setNewPaymentValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addPaymentMethod();
                  } else if (e.key === "Escape") {
                    setAddMode(false);
                    setNewPaymentValue("");
                  }
                }}
                onBlur={() => addPaymentMethod()}
                placeholder="Type and press Enter"
                className="px-4 h-[43px] rounded-[12px] text-[16px] font-semibold tracking-[-0.02em] border border-[#4F46E5]/50 text-[#1E293B] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none"
                style={{ fontFamily: "DM Sans", minWidth: "180px" }}
                aria-label="New payment method"
              />
            )}
          </div>
        </div>

        {/* Invoice Print Settings */}
        <div className="mt-6 w-full bg-white rounded-2xl border border-[#EEF0F4] p-8 flex flex-col gap-6">
          <h3
            className="text-[17px] font-semibold text-[#0F172A] tracking-[-0.02em]"
            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
          >
            Invoice Print Settings
          </h3>

          {/* Paper Type Selection */}
          <div className="flex flex-col gap-4 pb-4 border-b border-[#94A3B8]/60">
            <div className="flex items-center gap-12">
              <button
                type="button"
                onClick={() => setPaperType("regular")}
                className="flex flex-col items-center gap-2"
              >
                <span
                  className={`text-[18px] font-semibold tracking-[-0.02em] ${paperType === "regular"
                    ? "text-[#4F46E5]"
                    : "text-[#64748B]"
                    }`}
                  style={{ fontFamily: "DM Sans" }}
                >
                  Regular Paper
                </span>
                {paperType === "regular" && (
                  <div className="w-7 h-0.5 bg-[#4F46E5] rounded-full" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPaperType("thermal")}
                className="flex flex-col items-center gap-2"
              >
                <span
                  className={`text-[18px] font-semibold tracking-[-0.02em] ${paperType === "thermal"
                    ? "text-[#4F46E5]"
                    : "text-[#64748B]"
                    }`}
                  style={{ fontFamily: "DM Sans" }}
                >
                  Thermal Paper
                </span>
                {paperType === "thermal" && (
                  <div className="w-[53px] h-0.5 bg-[#4F46E5] rounded-full" />
                )}
              </button>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex gap-8 relative">
            {/* Left Column - Settings */}
            <div className="flex-1 flex flex-col relative gap-11 max-h-[calc(100vh-300px)] overflow-y-auto pr-4 scroll-smooth pt-8">
              {/* Invoice Type Selection */}
              <div className="flex justify-center items-center gap-6">
                <button
                  type="button"
                  onClick={() =>
                    setInvoiceTypeIndex((prev) =>
                      prev > 0 ? prev - 1 : activeInvoiceTypes.length - 1
                    )
                  }
                  className="w-6 h-6 flex items-center justify-center"
                >
                  <ArrowLeft className="w-6 h-6 text-[#171717]" />
                </button>
                <div className="flex items-center gap-6">
                  {activeInvoiceTypes.map((type, idx) => {
                    const isSelected = invoiceTypeIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setInvoiceTypeIndex(idx)}
                        className="flex flex-col items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <div
                          className={`w-16 h-20 rounded-lg transition-all ${isSelected
                            ? "bg-[#4F46E5] shadow-md"
                            : "bg-[#E8E8E8] hover:bg-[#D0D0D0]"
                            }`}
                        />
                        <span
                          className={`text-[14px] font-medium tracking-[-0.02em] ${isSelected ? "text-[#4F46E5]" : "text-[#000000]"
                            }`}
                          style={{ fontFamily: "DM Sans" }}
                        >
                          {type}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setInvoiceTypeIndex((prev) =>
                      prev < activeInvoiceTypes.length - 1 ? prev + 1 : 0
                    )
                  }
                  className="w-6 h-6 flex items-center justify-center"
                >
                  <ArrowRight className="w-6 h-6 text-[#171717]" />
                </button>
              </div>

              {/* Choose Primary Color */}
              <div className="flex flex-col gap-8 px-8">
                <div className="flex flex-col gap-3">
                  <h4
                    className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                  >
                    Choose Primary color
                  </h4>
                  <div className="w-full h-px bg-[#94A3B8]/60" />
                </div>

                <div className="flex items-start gap-5">
                  {/* Color Palette Grid */}
                  <div className="flex flex-col">
                    <div className="grid grid-cols-6 gap-4">
                      {colorPalette.map((color, idx) => {
                        const isSelected = primaryColor === color;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setPrimaryColor(color);
                              setHexCode(color);
                            }}
                            className="relative w-7 h-7 rounded-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 transition-all"
                            style={{ backgroundColor: color }}
                            aria-label={`Select color ${color}`}
                          >
                            {isSelected && (
                              <div className="absolute inset-0 rounded-full border-2 border-[#1E293B] pointer-events-none" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Vertical Divider */}
                  <div className="w-px h-[63px] bg-[#94A3B8]/60" />

                  {/* HEX Code Input */}
                  <div className="flex flex-col gap-1 relative">
                    <label
                      className="text-[14px] font-semibold text-[#1E293B] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                    >
                      HEX Code
                    </label>
                    <div className="relative w-[132px]">
                      <input
                        type="text"
                        value={hexCode}
                        onChange={(e) => {
                          let val = e.target.value
                            .replace(/[^#0-9A-Fa-f]/g, "")
                            .slice(0, 7);
                          if (!val.startsWith("#") && val.length > 0) {
                            val = "#" + val.replace(/#/g, "");
                          }
                          setHexCode(val);
                          if (val.length === 7 && val.startsWith("#")) {
                            setPrimaryColor(val);
                          }
                        }}
                        onBlur={() => {
                          if (!hexCode.startsWith("#") && hexCode.length > 0) {
                            const formatted = "#" + hexCode.replace(/#/g, "");
                            setHexCode(formatted);
                            if (formatted.length === 7) {
                              setPrimaryColor(formatted);
                            }
                          }
                        }}
                        placeholder="######"
                        className="w-full h-9 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-3 pr-10 text-[14px] text-[#94A3B8] outline-none placeholder:text-[#94A3B8]"
                        style={{ fontFamily: "DM Sans" }}
                      />
                      <button
                        type="button"
                        data-color-wheel
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowColorPicker((prev) => !prev);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                        aria-label="Open color picker"
                      >
                        {/* Color wheel icon representation */}
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <circle
                            cx="10"
                            cy="10"
                            r="9"
                            stroke="#64748B"
                            strokeWidth="1"
                            fill="none"
                          />
                          <circle
                            cx="10"
                            cy="10"
                            r="5"
                            fill={primaryColor}
                            opacity="0.3"
                          />
                          <circle cx="10" cy="10" r="2" fill={primaryColor} />
                        </svg>
                      </button>
                    </div>

                    {/* Color Picker Popup */}
                    {showColorPicker && (
                      <div
                        ref={colorPickerRef}
                        className="absolute z-50 mt-2"
                        style={{ top: "100%", right: 0 }}
                      >
                        <div className="shadow-lg rounded-lg overflow-hidden">
                          <SketchPicker
                            color={primaryColor}
                            onChange={handleColorChange}
                            disableAlpha={false}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Make Regular Default Toggle */}
                <div className="flex items-start gap-6">
                  <Switcher1
                    checked={makeRegularDefault}
                    onChange={() => setMakeRegularDefault((prev) => !prev)}
                    size="sm"
                    className="mt-1"
                  />
                  <div className="flex-1 flex flex-col gap-2">
                    <p
                      className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      Make this {paperType === "thermal" ? "Thermal" : "Regular"} as default
                    </p>
                    <p
                      className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      final price of each item after all adjustments and
                      discounts.
                    </p>
                  </div>
                </div>
              </div>

              {/* Paper Settings */}
              <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <h4
                    className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                  >
                    Paper Settings
                  </h4>
                  <div className="w-full h-px bg-[#94A3B8]/60" />
                </div>

                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label
                      className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                    >
                      Paper Size
                    </label>
                    <div className="relative">
                      {paperType === "thermal" ? (
                        <div className="flex flex-col gap-2">
                          <div className="relative">
                            <select
                              value={thermalPaperSize}
                              onChange={(e) => setThermalPaperSize(e.target.value)}
                              className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#94A3B8] outline-none appearance-none cursor-pointer"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              <option value="58mm">2 Inch (58mm)</option>
                              <option value="80mm">3 Inch (80mm)</option>
                              <option value="100mm">4 Inch (100mm)</option>
                              <option value="custom">Custom</option>
                            </select>
                            <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                          {thermalPaperSize === "custom" && (
                            <input
                              type="text"
                              value={customThermalWidth}
                              onChange={(e) => setCustomThermalWidth(e.target.value)}
                              placeholder="Enter custom size (e.g. 48 chars or 60mm)"
                              className="w-full h-12 mt-2 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            />
                          )}
                        </div>
                      ) : (
                        <>
                          <select
                            value={paperSize}
                            onChange={(e) => setPaperSize(e.target.value)}
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#94A3B8] outline-none appearance-none cursor-pointer"
                            style={{ fontFamily: "DM Sans" }}
                          >
                            <option value="A4">A4</option>
                            <option value="A5">A5</option>
                            <option value="Letter">Letter</option>
                            <option value="Legal">Legal</option>
                          </select>
                          <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                    >
                      Paper Orientation
                    </label>
                    <div className="relative">
                      <select
                        value={paperOrientation}
                        onChange={(e) => setPaperOrientation(e.target.value)}
                        className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#94A3B8] outline-none appearance-none cursor-pointer"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        <option value="portrait">Portrait</option>
                        <option value="landscape">Landscape</option>
                      </select>
                      <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Header and Company Info */}
              <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <h4
                    className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                  >
                    Header and Company Info
                  </h4>
                  <div className="w-full h-px bg-[#94A3B8]/60" />
                </div>

                <div className="flex flex-col gap-6">
                  {/* Company Name Toggle with Conditional Fields */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyName}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyName: !prev.companyName,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company Name
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* Conditional Input Fields for Company Name */}
                    {printSettings.companyName && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Company Name
                          </label>
                          <input
                            type="text"
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Enter company name"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Company Name Size
                          </label>
                          <div className="relative">
                            <select
                              value={companyNameSize}
                              onChange={(e) =>
                                setCompanyNameSize(e.target.value)
                              }
                              className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] outline-none appearance-none cursor-pointer"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              <option value="small">Small</option>
                              <option value="medium">Medium</option>
                              <option value="large">Large</option>
                              <option value="xlarge">Extra Large</option>
                            </select>
                            <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Company Name Position
                          </label>
                          <div className="relative">
                            <select
                              value={companyNamePosition}
                              onChange={(e) =>
                                setCompanyNamePosition(e.target.value)
                              }
                              className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#1E293B] outline-none appearance-none cursor-pointer"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              <option value="left">Left</option>
                              <option value="right">Right</option>
                              <option value="center">Center</option>
                            </select>
                            <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Company Logo Toggle */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyLogo}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyLogo: !prev.companyLogo,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company Logo
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* File Upload Area */}
                    {printSettings.companyLogo && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <label
                          htmlFor="logo-upload"
                          className="relative flex flex-col items-center justify-center gap-3 p-8 rounded-[14px] border-2 border-dashed border-[#4F46E5] bg-[rgba(79,70,229,0.05)] cursor-pointer hover:bg-[rgba(79,70,229,0.08)] transition-colors"
                        >
                          <input
                            id="logo-upload"
                            type="file"
                            accept="image/png,image/jpeg,image/jpg"
                            onChange={handleLogoUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          {logoPreview ? (
                            <div className="flex flex-col items-center gap-3">
                              <Image
                                src={logoPreview}
                                alt="Company logo preview"
                                width={200}
                                height={100}
                                className="max-w-[200px] max-h-[100px] object-contain rounded-lg"
                              />
                              <span
                                className="text-[14px] font-semibold text-[#1E293B]"
                                style={{ fontFamily: "DM Sans" }}
                              >
                                Click to change logo
                              </span>
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-col items-center gap-2">
                                <Upload className="w-8 h-8 text-[#4F46E5]" />
                                <span
                                  className="text-[16px] font-semibold text-[#1E293B]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Browse File
                                </span>
                                <span
                                  className="text-[13px] text-[#94A3B8] text-center"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Upload PNG or JPEG format of Logo (max 300KB)
                                </span>
                              </div>
                            </>
                          )}
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                    >
                      Invoice Text Size
                    </label>
                    <div className="relative">
                      <select
                        value={invoiceTextSize}
                        onChange={(e) => setInvoiceTextSize(e.target.value)}
                        className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-[16px] text-[#94A3B8] outline-none appearance-none cursor-pointer"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        <option value="small">Small</option>
                        <option value="medium">Medium</option>
                        <option value="large">Large</option>
                      </select>
                      <ChevronDown className="w-6 h-6 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-end justify-end gap-5 pb-1">
                      <div className="flex items-center gap-2">
                        <label
                          className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                          style={{
                            fontFamily: "DM Sans",
                            lineHeight: "1.302em",
                          }}
                        >
                          Extra Space on TOP
                        </label>
                        <Info className="w-2.5 h-2.5 text-[#64748B]" />
                      </div>
                      <div className="w-px h-4 bg-[#000000]" />
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExtraSpaceTop((prev) => Math.min(prev + 1, 100))
                          }
                          className="w-6 h-3.5 flex items-center justify-center"
                        >
                          <ChevronUp className="w-3.5 h-3.5 text-[#64748B]" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExtraSpaceTop((prev) => Math.max(prev - 1, 0))
                          }
                          className="w-6 h-3.5 flex items-center justify-center"
                        >
                          <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="number"
                      value={extraSpaceTop}
                      onChange={(e) =>
                        setExtraSpaceTop(
                          Math.max(
                            0,
                            Math.min(100, parseInt(e.target.value) || 0)
                          )
                        )
                      }
                      className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] outline-none"
                      style={{ fontFamily: "DM Sans" }}
                    />
                  </div>

                  {/* Company Address Toggle with Conditional Input */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyAddress}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyAddress: !prev.companyAddress,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company Address
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* Conditional Input Field for Company Address */}
                    {printSettings.companyAddress && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Text
                          </label>
                          <input
                            type="text"
                            value={companyAddress}
                            onChange={(e) => setCompanyAddress(e.target.value)}
                            placeholder="Enter company address"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Company Phone Number Toggle with Conditional Input */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyPhone}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyPhone: !prev.companyPhone,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company Phone Number
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* Conditional Input Field for Company Phone */}
                    {printSettings.companyPhone && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Text
                          </label>
                          <input
                            type="tel"
                            value={companyPhone}
                            onChange={(e) => setCompanyPhone(e.target.value)}
                            placeholder="Enter company phone number"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Company Email Toggle with Conditional Input */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyEmail}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyEmail: !prev.companyEmail,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company Email
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* Conditional Input Field for Company Email */}
                    {printSettings.companyEmail && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Text
                          </label>
                          <input
                            type="email"
                            value={companyEmail}
                            onChange={(e) => setCompanyEmail(e.target.value)}
                            placeholder="Enter company email"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Company GSTIN on Sale Toggle with Conditional Input */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={printSettings.companyGstin}
                        onChange={() =>
                          setPrintSettings((prev) => ({
                            ...prev,
                            companyGstin: !prev.companyGstin,
                          }))
                        }
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Company GSTIN on Sale
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and
                          discount.
                        </p>
                      </div>
                    </div>

                    {/* Conditional Input Field for Company GSTIN */}
                    {printSettings.companyGstin && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{
                              fontFamily: "DM Sans",
                              lineHeight: "1.302em",
                            }}
                          >
                            Text
                          </label>
                          <input
                            type="text"
                            value={companyGstin}
                            onChange={(e) => setCompanyGstin(e.target.value)}
                            placeholder="Enter company GSTIN"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Invoice Table Columns */}
              <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h4
                      className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                    >
                      Invoice Table Columns
                    </h4>
                    <span
                      className="text-[14px] font-medium text-[#94A3B8] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      Select upto 7 options
                    </span>
                  </div>
                  <div className="w-full h-px bg-[#94A3B8]/60" />
                </div>

                <div className="flex flex-col gap-4">
                  {columnLimitError && (
                    <div className="text-[14px] font-medium text-[#4F46E5]">
                      {columnLimitError}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-4">
                    {Object.entries(printTableColumns).map(([key, checked]) => {
                      const column = salesColumns.find(
                        (col) => col.key === key
                      );
                      if (!column) return null;
                      const isDisabled = false; // totalAmount should be selectable
                      const currentlySelected = Object.values(
                        printTableColumns
                      ).filter((val) => val).length;
                      const wouldExceedLimit =
                        !checked && currentlySelected >= 7;

                      return (
                        <label
                          key={key}
                          className={`flex items-center gap-4 cursor-pointer ${isDisabled || wouldExceedLimit
                            ? "opacity-60 cursor-not-allowed"
                            : ""
                            }`}
                        >
                          <span
                            className={`flex items-center justify-center w-5 h-5 rounded border ${checked
                              ? "bg-[#4F46E5] border-[#4F46E5]"
                              : "bg-white border-[#E0E0E0]"
                              }`}
                          >
                            {checked && (
                              <Check className="w-3.5 h-3.5 text-white" />
                            )}
                          </span>
                          <span
                            className={`text-[13px] font-medium tracking-[-0.02em] ${checked ? "text-[#1E293B]" : "text-[#94A3B8]"
                              }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            {column.label}
                          </span>
                          {column.info && (
                            <span className="flex items-center justify-center w-2.75 h-2.75 rounded-full bg-[#94A3B8] text-[10px] italic text-white">
                              i
                            </span>
                          )}
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              if (isDisabled) return;

                              const currentCount = Object.values(
                                printTableColumns
                              ).filter((val) => val).length;

                              if (!checked && currentCount >= 7) {
                                setColumnLimitError("Only 7 options allowed");
                                // Clear error after 3 seconds
                                setTimeout(() => setColumnLimitError(""), 3000);
                                return;
                              }

                              setColumnLimitError("");
                              setPrintTableColumns((prev) => {
                                const updated = {
                                  ...prev,
                                  [key]: !prev[key],
                                };

                                // Track the order when a column is checked
                                if (updated[key]) {
                                  // Add to order if not already present
                                  setPrintTableColumnOrder((prevOrder) => {
                                    if (!prevOrder.includes(key)) {
                                      return [...prevOrder, key];
                                    }
                                    return prevOrder;
                                  });
                                } else {
                                  // Remove from order when unchecked
                                  setPrintTableColumnOrder((prevOrder) =>
                                    prevOrder.filter((k) => k !== key)
                                  );
                                }

                                return updated;
                              });
                            }}
                            disabled={isDisabled || wouldExceedLimit}
                            className="sr-only"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <h4
                    className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                    style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                  >
                    Footer
                  </h4>
                  <div className="w-full h-px bg-[#94A3B8]/60" />
                </div>

                <div className="flex flex-col gap-4">
                  <div className="flex items-start gap-6">
                    <Switcher1
                      checked={printSettings.endingNote}
                      onChange={() =>
                        setPrintSettings((prev) => ({
                          ...prev,
                          endingNote: !prev.endingNote,
                        }))
                      }
                      size="sm"
                      className="mt-1"
                    />
                    <div className="flex-1 flex flex-col gap-2">
                      <p
                        className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Ending Note
                      </p>
                      <p
                        className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        final price of each item after all adjustments and
                        discount.
                      </p>
                    </div>
                  </div>

                  {/* Conditional Input Field for Ending Note */}
                  {printSettings.endingNote && (
                    <div
                      ref={endingNoteRef}
                      className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0"
                    >
                      <div className="flex flex-col gap-1">
                        <label
                          className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                          style={{
                            fontFamily: "DM Sans",
                            lineHeight: "1.302em",
                          }}
                        >
                          Text
                        </label>
                        <textarea
                          value={endingNote}
                          onChange={(e) => setEndingNote(e.target.value)}
                          placeholder="Enter Ending Note"
                          rows={4}
                          className="w-full rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 py-3 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none resize-vertical"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bank Details (Thermal Only) */}
              {paperType === "thermal" && (
                <div className="flex flex-col gap-8">
                  <div className="flex flex-col gap-3">
                    <h4
                      className="text-[18px] font-semibold text-[#000000] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                    >
                      Bank Details
                    </h4>
                    <div className="w-full h-px bg-[#94A3B8]/60" />
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={bankDetailsToggle}
                        onChange={() => setBankDetailsToggle((prev) => !prev)}
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-[16px] font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Include Bank Details
                        </p>
                        <p
                          className="text-[13px] text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Show bank account info on thermal receipts.
                        </p>
                      </div>
                    </div>

                    {bankDetailsToggle && (
                      <div className="ml-12 flex flex-col gap-4 overflow-hidden transition-[max-height,opacity,transform] duration-300 ease-in-out will-change-[max-height,opacity,transform] opacity-100 translate-y-0">
                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                          >
                            Bank Name
                          </label>
                          <input
                            type="text"
                            value={bankName}
                            onChange={(e) => setBankName(e.target.value)}
                            placeholder="Enter bank name"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                          >
                            Account Name
                          </label>
                          <input
                            type="text"
                            value={bankAccName}
                            onChange={(e) => setBankAccName(e.target.value)}
                            placeholder="Enter account name"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                          >
                            Account No
                          </label>
                          <input
                            type="text"
                            value={bankAccNo}
                            onChange={(e) => setBankAccNo(e.target.value)}
                            placeholder="Enter account number"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            className="text-[16px] font-semibold text-[#0F172A] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                          >
                            IFSC Code
                          </label>
                          <input
                            type="text"
                            value={bankIfsc}
                            onChange={(e) => setBankIfsc(e.target.value)}
                            placeholder="Enter IFSC code"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-4 text-[16px] text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
                            style={{ fontFamily: "DM Sans" }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Preview */}
            <div className="w-[469px] flex flex-col gap-2 sticky top-8 self-start">
              <div className="flex items-center justify-between mb-2">
                <h4
                  className="text-[16px] font-semibold text-[#000000] tracking-[-0.02em]"
                  style={{ fontFamily: "DM Sans", lineHeight: "1em" }}
                >
                  Preview
                </h4>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewScale((prev) => Math.min(prev + 0.1, 1.5))
                    }
                    className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                    title="Zoom In"
                    aria-label="Zoom In"
                  >
                    <ZoomIn className="w-4 h-4 text-[#64748B]" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewScale((prev) => Math.max(prev - 0.1, 0.2))
                    }
                    className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                    title="Zoom Out"
                    aria-label="Zoom Out"
                  >
                    <ZoomOut className="w-4 h-4 text-[#64748B]" />
                  </button>
                </div>
              </div>
              <div
                className={`w-full border border-[#000000]/60 rounded-lg bg-white ${paperType === "thermal" ? "overflow-y-auto" : "overflow-hidden"}`}
                style={{
                  aspectRatio: paperType === "thermal"
                    ? undefined
                    : paperOrientation === "portrait"
                      ? "210/297"
                      : "297/210",
                  maxHeight: "80vh",
                  minHeight: paperType === "thermal" ? "500px" : undefined,
                }}
              >
                <InvoicePreview
                  key={`${selectedTemplate}-${paperOrientation}`}
                  templateId={selectedTemplate}
                  orientation={paperOrientation as "portrait" | "landscape"}
                  settings={previewSettings}
                  scale={previewScale}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 mb-6 flex flex-col sm:flex-row gap-4 justify-end pr-8">
          <button
            type="button"
            onClick={() => {
              // Handle cancel - could navigate back or reset form
              window.history.back();
            }}
            className="w-full sm:w-auto px-8 h-11 rounded-[27px] bg-[rgba(148,163,184,0.2)] text-[#94A3B8] font-semibold tracking-[-0.02em] hover:bg-[rgba(148,163,184,0.3)] transition-colors"
            style={{ fontFamily: "DM Sans" }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="w-full sm:w-auto px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition disabled:opacity-70 disabled:cursor-not-allowed inline-flex items-center justify-center"
            style={{ fontFamily: "DM Sans" }}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Settings"
            )}
          </button>
        </div>
      </div>

      <div className="mb-8 mt-6 flex flex-col gap-6">
        {DEMO_MODE && <VehicleListCard />}
        <WhatsAppMessageCard />
      </div>

      {/* Status Modal */}
      <StatusModal
        isOpen={modalState.isOpen}
        type={modalState.type}
        message={modalState.message}
        onClose={() => setModalState((prev) => ({ ...prev, isOpen: false }))}
        autoClose={modalState.type === "success"}
        autoCloseDelay={3000}
      />
    </DashboardLayout>
  );
}
