"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import DashboardHeader from "../../components/DashboardHeader";
import Switcher1 from "@/components/Switcher1";
import BarcodePreview from "./components/BarcodePreview";
import { createBarcodeSettings, updateBarcodeSettings, getBarcodeSettings, BarcodeSettingsUpdateRequest, BarcodeSettingsRequest, BarcodeTitle } from "./services/barcodeSettingsApi";
import { getPrintSettings, createPrintSettings, updatePrintSettings } from "./services/barcodePrintSettingsApi";
import { useAuth } from "@/hooks/useAuth";
import { useAuthContext } from "@/context/AuthContext";

type SearchOption = "Barcode" | "Itemcode" | "Itemname";

export default function BarcodeOptionsPage() {
  const { isInitialized } = useAuthContext();
  const { store: _store } = useAuth();
  void _store; // Store is available for future use
  const [activeTab, setActiveTab] = useState<"search" | "settings" | "print">("search");

  // Barcode Print Settings state
  const [stickerWidth, setStickerWidth] = useState("38");       // mm
  const [stickerHeight, setStickerHeight] = useState("20");     // mm
  const [stickersPerRow, setStickersPerRow] = useState("2");    // count
  const [pageWidth, setPageWidth] = useState("85");             // mm
  const [fontSizeBase, setFontSizeBase] = useState("9");        // px
  const [fontSizeMin, setFontSizeMin] = useState("7");          // px
  const [fontSizeMode, setFontSizeMode] = useState<"dynamic" | "fixed">("dynamic");
  const [marginTop, setMarginTop] = useState("0");             // mm
  const [marginBottom, setMarginBottom] = useState("0");       // mm
  const [marginLeft, setMarginLeft] = useState("0");           // mm
  const [marginRight, setMarginRight] = useState("0");         // mm
  const [horizontalGap, setHorizontalGap] = useState("0");     // mm
  const [verticalGap, setVerticalGap] = useState("0");         // mm
  const [orientation, setOrientation] = useState<"single" | "double">("single");
  const [leftMarginTop, setLeftMarginTop] = useState("0");
  const [leftMarginBottom, setLeftMarginBottom] = useState("0");
  const [leftMarginLeft, setLeftMarginLeft] = useState("0");
  const [leftMarginRight, setLeftMarginRight] = useState("0");
  const [rightMarginTop, setRightMarginTop] = useState("0");
  const [rightMarginBottom, setRightMarginBottom] = useState("0");
  const [rightMarginLeft, setRightMarginLeft] = useState("0");
  const [rightMarginRight, setRightMarginRight] = useState("0");
  const [selectedOption, setSelectedOption] = useState<SearchOption>("Barcode");
  const [searchValue, setSearchValue] = useState("");

  // Barcode Settings state
  const [barcodeEnabled, setBarcodeEnabled] = useState(true);
  const [barcodeMode, setBarcodeMode] = useState<"manual" | "auto">("auto");
  const [prefix, setPrefix] = useState("");
  const [startNumber, setStartNumber] = useState("1");
  const [minDigits, setMinDigits] = useState("4");
  const [suffix, setSuffix] = useState("");
  const [title1, setTitle1] = useState(false);
  const [title1Option, setTitle1Option] = useState<"Company Name" | "Product Name" | "Product Code" | null>(null);
  const [title1Size, setTitle1Size] = useState("0");
  const [title21, setTitle21] = useState(false);
  const [title21Column, setTitle21Column] = useState("");
  const [title21Size, setTitle21Size] = useState("0");
  const [title22, setTitle22] = useState(false);
  const [title22Column, setTitle22Column] = useState("");
  const [title22Size, setTitle22Size] = useState("0");
  const [title23, setTitle23] = useState(false);
  const [title23Column, setTitle23Column] = useState("");
  const [title23Size, setTitle23Size] = useState("0");
  const [title31, setTitle31] = useState(false);
  const [title31Column, setTitle31Column] = useState("");
  const [title31Size, setTitle31Size] = useState("0");
  const [title32, setTitle32] = useState(false);
  const [title32Column, setTitle32Column] = useState("");
  const [title32Size, setTitle32Size] = useState("0");
  const [title33, setTitle33] = useState(false);
  const [title33Column, setTitle33Column] = useState("");
  const [title33Size, setTitle33Size] = useState("0");
  const [billCostCode, setBillCostCode] = useState(false);
  const [billCodeProperties, setBillCodeProperties] = useState<Record<string, string>>({
    "0": "",
    "1": "",
    "2": "",
    "3": "",
    "4": "",
    "5": "",
    "6": "",
    "7": "",
    "8": "",
    "9": "",
  });
  const [applicableTo, setApplicableTo] = useState<"prate" | "cost" | "srate">("prate");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasExistingSettings, setHasExistingSettings] = useState(false);
  const [hasPrintSettings, setHasPrintSettings] = useState(false);
  const [snackbar, setSnackbar] = useState({
    show: false,
    message: '',
    type: 'error' as 'error' | 'success'
  });

  const showSnackbar = (message: string, type: 'error' | 'success' = 'error') => {
    setSnackbar({
      show: true,
      message,
      type
    });

    // Auto-hide after 3 seconds
    setTimeout(() => {
      setSnackbar(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  const searchOptions: SearchOption[] = ["Barcode", "Itemcode", "Itemname"];

  // Column options for dropdowns
  const columnOptions = [
    "Product Name",
    "Product Code",
    "Category",
    "Price",
    "Cost",
    "Stock",
    "Description",
    "Brand",
    "SKU",
    "Barcode"
  ];

  // Helper function to get available options for a dropdown (excluding already selected ones)
  const getAvailableOptions = (currentValue: string) => {
    // Get all selected options from other dropdowns
    const selectedOptions = new Set<string>();

    // Add Title 1 option if it's one of the column options
    if (title1 && title1Option) {
      if (title1Option === "Product Name" || title1Option === "Product Code") {
        if (title1Option !== currentValue) {
          selectedOptions.add(title1Option);
        }
      }
    }

    // Add other title column selections (excluding current dropdown's value)
    if (title21Column && title21Column !== currentValue) selectedOptions.add(title21Column);
    if (title22Column && title22Column !== currentValue) selectedOptions.add(title22Column);
    if (title23Column && title23Column !== currentValue) selectedOptions.add(title23Column);
    if (title31Column && title31Column !== currentValue) selectedOptions.add(title31Column);
    if (title32Column && title32Column !== currentValue) selectedOptions.add(title32Column);
    if (title33Column && title33Column !== currentValue) selectedOptions.add(title33Column);

    // Filter out selected options, but always include the current value
    return columnOptions.filter(option =>
      !selectedOptions.has(option) || option === currentValue
    );
  };


  // Load barcode settings on component mount
  useEffect(() => {
    if (!isInitialized) return;

    const loadSettings = async () => {
      setIsLoading(true);
      try {
        // Load Title 1 option from localStorage
        if (typeof window !== 'undefined') {
          const savedTitle1Option = localStorage.getItem('barcode_title1_option');
          if (savedTitle1Option && (savedTitle1Option === "Company Name" || savedTitle1Option === "Product Name" || savedTitle1Option === "Product Code")) {
            setTitle1Option(savedTitle1Option as "Company Name" | "Product Name" | "Product Code");
          }
        }

        const response = await getBarcodeSettings();
        console.log("📥 GET Response:", response);

        // The API returns data directly or nested in response.data
        const settings = (response.data || response) as BarcodeSettingsUpdateRequest | BarcodeSettingsRequest;
        console.log("📋 Parsed Settings:", settings);
        console.log("📋 Barcode Titles:", settings.barcodeTitles);
        const fromDefault = (response as { fromDefault?: boolean })?.fromDefault === true;
        setHasExistingSettings(!fromDefault);

        // Check if settings object has the expected properties
        if (settings && (settings.prefix !== undefined || settings.totalLength !== undefined)) {
          // Map API response to component state
          const prefixValue: string = (settings.prefix as string) || "";
          const suffixValue: string = (settings.suffix as string) || "";
          const totalLength: number = (settings.totalLength as number) || 13;

          setPrefix(prefixValue);

          // startNumber might not be in response, so handle it safely
          if ('startNumber' in settings && settings.startNumber !== undefined) {
            setStartNumber(settings.startNumber.toString());
          } else {
            setStartNumber("1");
          }

          // Calculate minDigits from totalLength, prefix, and suffix
          const calculatedMinDigits = Math.max(
            1,
            totalLength - prefixValue.length - suffixValue.length
          );
          setMinDigits(calculatedMinDigits.toString());

          setSuffix(suffixValue);
          setBarcodeMode(settings.allowManual ? "manual" : "auto");

          // IMPORTANT: Reset all title states before loading from API
          setTitle1(false);
          setTitle21(false);
          setTitle22(false);
          setTitle23(false);
          setTitle31(false);
          setTitle32(false);
          setTitle33(false);
          setTitle21Column("");
          setTitle22Column("");
          setTitle23Column("");
          setTitle31Column("");
          setTitle32Column("");
          setTitle33Column("");
          setBillCostCode(false);

          // Load barcodeTitles if present
          if (settings.barcodeTitles && Array.isArray(settings.barcodeTitles)) {
            console.log("📋 Processing barcodeTitles array:", settings.barcodeTitles);
            // Process each title object in the array
            // Note: Each object may contain multiple title properties, or they may be separate objects
            settings.barcodeTitles.forEach((titleObj, index) => {
              console.log(`📋 Processing title object ${index}:`, titleObj);

              // Title 1
              if (titleObj.ifTitle1 && titleObj.title1) {
                console.log("✅ Loading Title 1:", titleObj.title1);
                setTitle1(true);
                // Set the selected option (should be one of the predefined options)
                if (titleObj.title1 === "Company Name" || titleObj.title1 === "Product Name" || titleObj.title1 === "Product Code") {
                  setTitle1Option(titleObj.title1 as "Company Name" | "Product Name" | "Product Code");
                  // Also save to localStorage
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('barcode_title1_option', titleObj.title1);
                  }
                }
                if (titleObj.size1 !== undefined) {
                  setTitle1Size(String(titleObj.size1));
                }
              }

              // Title 2 (was Title 2.1)
              if (titleObj.ifTitle2 && titleObj.title2) {
                console.log("✅ Loading Title 2:", titleObj.title2);
                setTitle21(true);
                setTitle21Column(titleObj.title2);
                if (titleObj.size2 !== undefined) {
                  setTitle21Size(String(titleObj.size2));
                }
              }

              // Title 3 (was Title 2.2)
              if (titleObj.ifTitle3 && titleObj.title3) {
                console.log("✅ Loading Title 3:", titleObj.title3);
                setTitle22(true);
                setTitle22Column(titleObj.title3);
                if (titleObj.size3 !== undefined) {
                  setTitle22Size(String(titleObj.size3));
                }
              }

              // Title 4 (was Title 2.3)
              if (titleObj.ifTitle4 && titleObj.title4) {
                console.log("✅ Loading Title 4:", titleObj.title4);
                setTitle23(true);
                setTitle23Column(titleObj.title4);
                if (titleObj.size4 !== undefined) {
                  setTitle23Size(String(titleObj.size4));
                }
              }

              // Title 5 (was Title 3.1)
              if (titleObj.ifTitle5 && titleObj.title5) {
                console.log("✅ Loading Title 5:", titleObj.title5);
                setTitle31(true);
                setTitle31Column(titleObj.title5);
                if (titleObj.size5 !== undefined) {
                  setTitle31Size(String(titleObj.size5));
                }
              }

              // Title 6 (was Title 3.2)
              if (titleObj.ifTitle6 && titleObj.title6) {
                console.log("✅ Loading Title 6:", titleObj.title6);
                setTitle32(true);
                setTitle32Column(titleObj.title6);
                if (titleObj.size6 !== undefined) {
                  setTitle32Size(String(titleObj.size6));
                }
              }

              // Title 7 (was Title 3.3)
              if (titleObj.ifTitle7 && titleObj.title7) {
                console.log("✅ Loading Title 7:", titleObj.title7);
                setTitle33(true);
                setTitle33Column(titleObj.title7);
                if (titleObj.size7 !== undefined) {
                  setTitle33Size(String(titleObj.size7));
                }
              }

            });
            console.log("📋 Finished processing barcodeTitles");
          } else {
            console.log("⚠️ No barcodeTitles found in response");
          }

          // Load Bill Cost Code settings
          const billCodeVal = !!settings.ifBillCodeCost;
          setBillCostCode(billCodeVal);
          if (billCodeVal) {
            console.log("✅ Loading Bill Cost Code settings");
            if (settings.billCodeProperties) {
              setBillCodeProperties(settings.billCodeProperties);
            }
            if (settings.applicableTo) {
              setApplicableTo(settings.applicableTo as "prate" | "cost" | "srate");
            }
          }
        }
      } catch {
        // Continue with default values if loading fails
      } finally {
        setIsLoading(false);
      }

      // Load print settings
      try {
        const printData = await getPrintSettings();
        const hasData = printData && Object.keys(printData).length > 0;
        setHasPrintSettings(hasData);
        if (hasData) {
          if (printData.labelWidth != null) setStickerWidth(String(printData.labelWidth));
          if (printData.labelHeight != null) setStickerHeight(String(printData.labelHeight));
          if (printData.stickersPerRow != null) setStickersPerRow(String(printData.stickersPerRow));
          if (printData.pageWidth != null) setPageWidth(String(printData.pageWidth));
          if (printData.fontSize != null) setFontSizeBase(String(printData.fontSize));
          if (printData.fontSizeMin != null) setFontSizeMin(String(printData.fontSizeMin));
          if (printData.fontSizeMode) setFontSizeMode(printData.fontSizeMode);
          if (printData.marginTop != null) setMarginTop(String(printData.marginTop));
          if (printData.marginBottom != null) setMarginBottom(String(printData.marginBottom));
          if (printData.marginLeft != null) setMarginLeft(String(printData.marginLeft));
          if (printData.marginRight != null) setMarginRight(String(printData.marginRight));
          if (printData.horizontalGap != null) setHorizontalGap(String(printData.horizontalGap));
          if (printData.verticalGap != null) setVerticalGap(String(printData.verticalGap));
          if (printData.orientation) setOrientation(printData.orientation);
          if (printData.leftMarginTop != null) setLeftMarginTop(String(printData.leftMarginTop));
          if (printData.leftMarginBottom != null) setLeftMarginBottom(String(printData.leftMarginBottom));
          if (printData.leftMarginLeft != null) setLeftMarginLeft(String(printData.leftMarginLeft));
          if (printData.leftMarginRight != null) setLeftMarginRight(String(printData.leftMarginRight));
          if (printData.rightMarginTop != null) setRightMarginTop(String(printData.rightMarginTop));
          if (printData.rightMarginBottom != null) setRightMarginBottom(String(printData.rightMarginBottom));
          if (printData.rightMarginLeft != null) setRightMarginLeft(String(printData.rightMarginLeft));
          if (printData.rightMarginRight != null) setRightMarginRight(String(printData.rightMarginRight));
        }
      } catch {
        // Continue with defaults if print settings fail to load
      }
    };

    loadSettings();
  }, [isInitialized]);

  const getPlaceholder = (option: SearchOption): string => {
    switch (option) {
      case "Barcode":
        return "Enter Barcode name";
      case "Itemcode":
        return "Enter Itemcode name";
      case "Itemname":
        return "Enter Itemname name";
      default:
        return "Enter name";
    }
  };

  const handleSearch = () => {
    // TODO: Implement search functionality
  };

  const getBarcodeFormat = (): string => {
    if (barcodeMode === "manual") {
      return "255497"; // Sample barcode for manual mode preview
    }
    const padded = `${parseInt(startNumber || "0", 10) || 0}`.padStart(
      parseInt(minDigits || "1", 10) || 1,
      "0"
    );
    const barcode = `${prefix}${padded}${suffix}`;
    // Return a valid barcode number (at least 1 digit) for preview
    // If empty, use sample barcode
    return barcode.trim() || "255497";
  };

  const handleSaveSettings = async () => {
    if (isSaving) return;

    // ── Print Settings tab save ──
    if (activeTab === 'print') {
      setIsSaving(true);
      try {
        const payload = {
          labelWidth: parseFloat(stickerWidth) || 38,
          labelHeight: parseFloat(stickerHeight) || 20,
          stickersPerRow: parseInt(stickersPerRow) || 2,
          pageWidth: parseFloat(pageWidth) || 85,
          fontSize: parseFloat(fontSizeBase) || 9,
          fontSizeMin: parseFloat(fontSizeMin) || 7,
          fontSizeMode,
          marginTop: parseFloat(marginTop) || 0,
          marginBottom: parseFloat(marginBottom) || 0,
          marginLeft: parseFloat(marginLeft) || 0,
          marginRight: parseFloat(marginRight) || 0,
          horizontalGap: parseFloat(horizontalGap) || 0,
          verticalGap: parseFloat(verticalGap) || 0,
          orientation,
          leftMarginTop: parseFloat(leftMarginTop) || 0,
          leftMarginBottom: parseFloat(leftMarginBottom) || 0,
          leftMarginLeft: parseFloat(leftMarginLeft) || 0,
          leftMarginRight: parseFloat(leftMarginRight) || 0,
          rightMarginTop: parseFloat(rightMarginTop) || 0,
          rightMarginBottom: parseFloat(rightMarginBottom) || 0,
          rightMarginLeft: parseFloat(rightMarginLeft) || 0,
          rightMarginRight: parseFloat(rightMarginRight) || 0,
        };
        if (hasPrintSettings) {
          await updatePrintSettings(payload);
        } else {
          await createPrintSettings(payload);
          setHasPrintSettings(true);
        }
        showSnackbar('Print settings saved successfully!', 'success');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        showSnackbar(`Failed to save print settings: ${msg}`, 'error');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    setIsSaving(true);
    try {
      // Calculate total length: prefix length + minDigits + suffix length
      const prefixLength = prefix.length;
      const suffixLength = suffix.length;
      const calculatedTotalLength = prefixLength + parseInt(minDigits || "1", 10) + suffixLength;

      // Build barcodeTitles array
      // Each object should only contain one title property pair
      // Mapping: Title 2.1 -> Title 2, Title 2.2 -> Title 3, Title 2.3 -> Title 4, Title 3.1 -> Title 5, Title 3.2 -> Title 6, Title 3.3 -> Title 7
      const barcodeTitles: BarcodeTitle[] = [];

      console.log("🔧 Building barcodeTitles array...");
      console.log("🔧 Title states:", {
        title1,
        title1Option,
        title21: "Title 2 (was 2.1)",
        title21Column,
        title22: "Title 3 (was 2.2)",
        title22Column,
        title23: "Title 4 (was 2.3)",
        title23Column,
        title31: "Title 5 (was 3.1)",
        title31Column,
        title32: "Title 6 (was 3.2)",
        title32Column,
        title33: "Title 7 (was 3.3)",
        title33Column,
        billCostCode,
      });

      // Validation for billCodeProperties if enabled
      if (billCostCode) {
        const invalidProperties = Object.values(billCodeProperties).some(
          val => !val || !/^[A-Z]$/.test(val)
        );
        if (invalidProperties) {
          showSnackbar("All Bill Cost Code properties must be a single uppercase letter (A-Z).", "error");
          setIsSaving(false);
          return;
        }
      }

      // Title 1 - use state value
      if (title1) {
        if (title1Option) {
          console.log("✅ Adding Title 1:", title1Option);
          barcodeTitles.push({
            ifTitle1: true,
            title1: title1Option,
            size1: parseFloat(title1Size) || 0,
          });
        }
      }

      // Title 2 (was Title 2.1)
      console.log("🔍 Title 2 check - enabled:", title21, "column:", title21Column);
      if (title21) {
        if (title21Column) {
          console.log("✅ Adding Title 2:", title21Column);
          barcodeTitles.push({
            ifTitle2: true,
            title2: title21Column,
            size2: parseFloat(title21Size) || 0,
          });
        } else {
          console.log("⚠️ Title 2 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 2 is not enabled");
      }

      // Title 3 (was Title 2.2)
      console.log("🔍 Title 3 check - enabled:", title22, "column:", title22Column);
      if (title22) {
        if (title22Column) {
          console.log("✅ Adding Title 3:", title22Column);
          barcodeTitles.push({
            ifTitle3: true,
            title3: title22Column,
            size3: parseFloat(title22Size) || 0,
          });
        } else {
          console.log("⚠️ Title 3 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 3 is not enabled");
      }

      // Title 4 (was Title 2.3)
      console.log("🔍 Title 4 check - enabled:", title23, "column:", title23Column);
      if (title23) {
        if (title23Column) {
          console.log("✅ Adding Title 4:", title23Column);
          barcodeTitles.push({
            ifTitle4: true,
            title4: title23Column,
            size4: parseFloat(title23Size) || 0,
          });
        } else {
          console.log("⚠️ Title 4 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 4 is not enabled");
      }

      // Title 5 (was Title 3.1)
      console.log("🔍 Title 5 check - enabled:", title31, "column:", title31Column);
      if (title31) {
        if (title31Column) {
          console.log("✅ Adding Title 5:", title31Column);
          barcodeTitles.push({
            ifTitle5: true,
            title5: title31Column,
            size5: parseFloat(title31Size) || 0,
          });
        } else {
          console.log("⚠️ Title 5 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 5 is not enabled");
      }

      // Title 6 (was Title 3.2)
      console.log("🔍 Title 6 check - enabled:", title32, "column:", title32Column);
      if (title32) {
        if (title32Column) {
          console.log("✅ Adding Title 6:", title32Column);
          barcodeTitles.push({
            ifTitle6: true,
            title6: title32Column,
            size6: parseFloat(title32Size) || 0,
          });
        } else {
          console.log("⚠️ Title 6 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 6 is not enabled");
      }

      // Title 7 (was Title 3.3)
      console.log("🔍 Title 7 check - enabled:", title33, "column:", title33Column);
      if (title33) {
        if (title33Column) {
          console.log("✅ Adding Title 7:", title33Column);
          barcodeTitles.push({
            ifTitle7: true,
            title7: title33Column,
            size7: parseFloat(title33Size) || 0,
          });
        } else {
          console.log("⚠️ Title 7 is enabled but no column selected");
        }
      } else {
        console.log("❌ Title 7 is not enabled");
      }

      // Bill Cost Code - handled separately in the request body

      console.log("📦 Final barcodeTitles array:", JSON.stringify(barcodeTitles, null, 2));
      console.log("📦 Number of titles:", barcodeTitles.length);

      const settingsExist = hasExistingSettings;

      if (settingsExist) {
        // Update existing settings (PUT request - no startNumber)
        const updateRequest: BarcodeSettingsUpdateRequest = {
          totalLength: calculatedTotalLength || 13,
          startNumber: parseInt(startNumber || "1", 10) || 1,
          prefix: prefix || "",
          suffix: suffix || "",
          padWith: "0",
          charset: "digits",
          uniquenessGlobal: true,
          allowManual: barcodeMode === "manual",
          autoChecksum: false,
          barcodeTitles: barcodeTitles,
          ifBillCodeCost: billCostCode,
          ...(billCostCode && {
            billCodeProperties: billCodeProperties,
            applicableTo: applicableTo,
          }),
        };

        console.log("🔄 Updating settings with PUT request");
        console.log("📤 PUT Request payload:", JSON.stringify(updateRequest, null, 2));
        console.log("📤 Number of titles in request:", barcodeTitles.length);

        const updateResponse = await updateBarcodeSettings(updateRequest);
        console.log("✅ Settings updated successfully with PUT");
        console.log("📥 Update Response:", updateResponse);

        // Validate response - API returns settings object directly or wrapped in data
        const responseData = updateResponse.data || updateResponse;
        if (responseData && (responseData.totalLength !== undefined || responseData.prefix !== undefined || ('id' in responseData && responseData.id))) {
          showSnackbar("Barcode settings updated successfully!", "success");
        } else if (updateResponse.message) {
          showSnackbar(updateResponse.message, "success");
        } else {
          showSnackbar("Settings updated successfully!", "success");
        }
      } else {
        // Create new settings (POST request - includes startNumber)
        const createRequest: BarcodeSettingsRequest = {
          totalLength: calculatedTotalLength || 13,
          startNumber: parseInt(startNumber || "1", 10) || 1,
          prefix: prefix || "",
          suffix: suffix || "",
          padWith: "0",
          charset: "digits",
          uniquenessGlobal: true,
          allowManual: barcodeMode === "manual",
          autoChecksum: false,
          barcodeTitles: barcodeTitles,
          ifBillCodeCost: billCostCode,
          ...(billCostCode && {
            billCodeProperties: billCodeProperties,
            applicableTo: applicableTo,
          }),
        };

        console.log("➕ Creating new settings with POST request");
        console.log("📤 POST Request payload:", JSON.stringify(createRequest, null, 2));
        console.log("📤 Number of titles in request:", barcodeTitles.length);

        const createResponse = await createBarcodeSettings(createRequest);
        console.log("✅ Settings created successfully with POST");
        console.log("📥 Create Response:", createResponse);

        // Validate response - API returns settings object directly or wrapped in data
        const responseData = createResponse.data || createResponse;
        if (responseData && (responseData.totalLength !== undefined || responseData.prefix !== undefined || ('id' in responseData && responseData.id))) {
          showSnackbar("Barcode settings saved successfully!", "success");
        } else if (createResponse.message) {
          showSnackbar(createResponse.message, "success");
        } else {
          showSnackbar("Settings saved successfully!", "success");
        }
        setHasExistingSettings(true);
      }
    } catch (error) {
      // Show error message with proper validation
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      console.error("❌ Error saving barcode settings:", error);
      showSnackbar(`Failed to save barcode settings: ${errorMessage}`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardHeader />

      {/* Breadcrumb */}
      <nav className="mb-0 text-sm" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[#64748B]" style={{ fontFamily: "DM Sans" }}>
          <li>
            <Link href="/dashboard/settings" className="hover:text-[#4F46E5] transition-colors">
              Settings
            </Link>
          </li>
          <li className="text-[#94A3B8]">/</li>
          <li className="text-[#1E293B] font-medium">Barcode Options</li>
        </ol>
      </nav>

      {/* Page Title */}
      <div className="mt-1 mb-5">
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
          Barcode Options
        </h2>
      </div>

      {/* Tabs and Content Container */}
      <div className="w-full bg-white rounded-2xl border border-[#EEF0F4] overflow-hidden">
        {/* Tabs Header */}
        <div className="px-8 pt-4 pb-2">
          <div className="flex items-center gap-12" style={{ fontFamily: "DM Sans" }}>
            {/* Barcode Search Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("search")}
              className="flex flex-col items-start gap-2 transition-all duration-300"
            >
              <span
                className={`text-lg font-semibold tracking-[-0.02em] transition-colors duration-300 ${activeTab === "search" ? "text-[#4F46E5]" : "text-[#64748B]"
                  }`}
              >
                Barcode Search
              </span>
              <div
                className={`h-0.5 bg-[#4F46E5] rounded-full transition-all duration-300 ${activeTab === "search" ? "w-7 opacity-100" : "w-0 opacity-0"
                  }`}
              />
            </button>

            {/* Barcode Settings Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className="flex flex-col items-start gap-2 transition-all duration-300"
            >
              <span
                className={`text-lg font-semibold tracking-[-0.02em] transition-colors duration-300 ${activeTab === "settings" ? "text-[#4F46E5]" : "text-[#64748B]"
                  }`}
              >
                Barcode Settings
              </span>
              <div
                className={`h-0.5 bg-[#4F46E5] rounded-full transition-all duration-300 ${activeTab === "settings" ? "w-[53px] opacity-100" : "w-0 opacity-0"
                  }`}
              />
            </button>

            {/* Print Settings Tab */}
            <button
              type="button"
              onClick={() => setActiveTab("print")}
              className="flex flex-col items-start gap-2 transition-all duration-300"
            >
              <span
                className={`text-lg font-semibold tracking-[-0.02em] transition-colors duration-300 ${activeTab === "print" ? "text-[#4F46E5]" : "text-[#64748B]"
                  }`}
              >
                Print Settings
              </span>
              <div
                className={`h-0.5 bg-[#4F46E5] rounded-full transition-all duration-300 ${activeTab === "print" ? "w-[69px] opacity-100" : "w-0 opacity-0"
                  }`}
              />
            </button>
          </div>
        </div>

        {/* Content with Animation */}
        <div className="px-8 pb-8 pt-2 relative overflow-hidden">
          <div className="relative min-h-[400px]">
            {/* Barcode Search Content */}
            <div
              className={`transition-all duration-500 ease-in-out ${activeTab === "search"
                ? "opacity-100 translate-x-0 pointer-events-auto relative z-10"
                : "opacity-0 -translate-x-4 pointer-events-none absolute inset-0 w-full z-0"
                }`}
            >
              <div className="flex flex-col gap-6">
                {/* Search by Section */}
                <div className="flex flex-col gap-6">
                  {/* First Row: Search by label and option buttons */}
                  <div className="flex items-center gap-4">
                    <label
                      className="text-base font-semibold text-[#0F172A] tracking-[-0.02em] whitespace-nowrap"
                      style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                    >
                      Search by
                    </label>
                    <div className="flex items-center gap-4">
                      {searchOptions.map((option) => {
                        const isSelected = selectedOption === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setSelectedOption(option)}
                            className={`px-4 py-3 rounded-xl border transition-all duration-200 ${isSelected
                              ? "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.5)]"
                              : "bg-[rgba(79,70,229,0.05)] border-[rgba(79,70,229,0.3)]"
                              }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            <span
                              className={`text-base font-semibold tracking-[-0.02em] transition-colors duration-200 ${isSelected ? "text-[#4F46E5]" : "text-[#4F46E5]/70"
                                }`}
                            >
                              {option}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Second Row: Input field and Search button */}
                  <div className="flex items-end gap-6">
                    <div className="flex items-end gap-6">
                      <div className="flex flex-col gap-1">
                        <label
                          className="text-base font-semibold text-[#0F172A] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          {selectedOption}
                        </label>
                        <input
                          type="text"
                          value={searchValue}
                          onChange={(e) => setSearchValue(e.target.value)}
                          placeholder={getPlaceholder(selectedOption)}
                          className="w-[587px] h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSearch}
                        className="px-8 py-3.5 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] hover:brightness-95 transition-all duration-200 h-12 active:scale-95"
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Search
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Barcode Settings Content */}
            <div
              className={`transition-all duration-500 ease-in-out ${activeTab === "settings"
                ? "opacity-100 translate-x-0 pointer-events-auto relative z-10"
                : "opacity-0 translate-x-4 pointer-events-none absolute inset-0 w-full z-0"
                }`}
            >
              <div className="flex flex-col gap-8">
                <div className="flex gap-8">
                  {/* Left Column - Settings */}
                  <div className="flex-1 flex flex-col gap-8 max-h-[485px] overflow-y-auto pr-4">
                    {/* Barcode Toggle */}
                    <div className="flex items-start gap-6">
                      <Switcher1
                        checked={barcodeEnabled}
                        onChange={() => setBarcodeEnabled(!barcodeEnabled)}
                        size="sm"
                        className="mt-1"
                      />
                      <div className="flex-1 flex flex-col gap-2">
                        <p
                          className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Barcode
                        </p>
                        <p
                          className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          final price of each item after all adjustments and discounts.
                        </p>
                      </div>
                    </div>

                    {/* Barcode Number Customisation */}
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-4">
                        <h3
                          className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                        >
                          Barcode Number Customisation
                        </h3>
                        <div className="w-full h-px bg-[#94A3B8]/60" />
                      </div>

                      {/* Radio Buttons */}
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="radio"
                            name="barcodeMode"
                            value="manual"
                            checked={barcodeMode === "manual"}
                            onChange={() => setBarcodeMode("manual")}
                            className="sr-only"
                          />
                          <div
                            className={`w-5 h-5 rounded-[10px] border-2 flex items-center justify-center transition-all duration-200 ${barcodeMode === "manual"
                              ? "border-[#059669]"
                              : "border-[#667085] group-hover:border-[#059669]/50"
                              }`}
                          >
                            {barcodeMode === "manual" && (
                              <div className="w-2.5 h-2.5 rounded-full bg-[#047857] transition-all duration-200" />
                            )}
                          </div>
                          <span
                            className={`text-base font-medium transition-colors duration-200 ${barcodeMode === "manual" ? "text-[#344054]" : "text-[#667085]"
                              }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            Manual Entry
                          </span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="radio"
                            name="barcodeMode"
                            value="auto"
                            checked={barcodeMode === "auto"}
                            onChange={() => setBarcodeMode("auto")}
                            className="sr-only"
                          />
                          <div
                            className={`w-5 h-5 rounded-[10px] border-2 flex items-center justify-center transition-all duration-200 ${barcodeMode === "auto"
                              ? "border-[#059669]"
                              : "border-[#667085] group-hover:border-[#059669]/50"
                              }`}
                          >
                            {barcodeMode === "auto" && (
                              <div className="w-2.5 h-2.5 rounded-full bg-[#047857] transition-all duration-200" />
                            )}
                          </div>
                          <span
                            className={`text-base font-medium transition-colors duration-200 ${barcodeMode === "auto" ? "text-[#344054]" : "text-[#667085]"
                              }`}
                            style={{ fontFamily: "DM Sans" }}
                          >
                            Auto-Generated Number
                          </span>
                        </label>
                      </div>

                      {/* Auto-Generated Fields - Only show when Auto-Generated Number is selected */}
                      <div
                        className={`overflow-hidden transition-all duration-300 ${barcodeMode === "auto"
                          ? "max-h-[500px] opacity-100"
                          : "max-h-0 opacity-0"
                          }`}
                      >
                        {barcodeMode === "auto" && (
                          <div className="flex flex-col gap-4 pt-2">
                            {/* Prefix */}
                            <div className="flex flex-col gap-1">
                              <label
                                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                              >
                                Prefix
                              </label>
                              <div className="relative">
                                <input
                                  type="text"
                                  value={prefix}
                                  onChange={(e) => setPrefix(e.target.value)}
                                  placeholder="Enter the starting letters or numbers"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                />
                              </div>
                            </div>

                            {/* Start Number */}
                            <div className="flex flex-col gap-1">
                              <label
                                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                              >
                                Start Number
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  value={startNumber}
                                  onChange={(e) => setStartNumber(e.target.value)}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  placeholder="Enter beginning number for counting"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                />
                              </div>
                            </div>

                            {/* Minimum digit of numbers */}
                            <div className="flex flex-col gap-1">
                              <label
                                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                              >
                                Minimum digit of numbers
                              </label>
                              <div className="relative">
                                <input
                                  type="number"
                                  value={minDigits}
                                  onChange={(e) => setMinDigits(e.target.value)}
                                  onWheel={(e) => e.currentTarget.blur()}
                                  placeholder="Enter minimum number of digits"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                />
                              </div>
                            </div>

                            {/* Suffix */}
                            <div className="flex flex-col gap-1">
                              <label
                                className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                              >
                                Suffix
                              </label>
                              <div className="relative">
                                <input
                                  type="text"
                                  value={suffix}
                                  onChange={(e) => setSuffix(e.target.value)}
                                  placeholder="Enter the ending letters or numbers"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Additional Toggles */}
                    <div className="flex flex-col gap-6">
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title1}
                            onChange={() => setTitle1(!title1)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 1
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Additional input area when Title 1 is enabled */}
                        {title1 && (
                          <div className="ml-[52px] flex flex-col gap-4">
                            {/* Choose from the option */}
                            <div className="flex flex-col gap-3">
                              <p
                                className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans" }}
                              >
                                Choose from the option
                              </p>
                              <div className="flex flex-wrap gap-3">
                                {/* Company Name */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTitle1Option("Company Name");
                                    if (typeof window !== 'undefined') {
                                      localStorage.setItem('barcode_title1_option', 'Company Name');
                                    }
                                  }}
                                  className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${title1Option === "Company Name"
                                    ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                    : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                    }`}
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Company Name
                                </button>
                                {/* Product Name */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTitle1Option("Product Name");
                                    if (typeof window !== 'undefined') {
                                      localStorage.setItem('barcode_title1_option', 'Product Name');
                                    }
                                  }}
                                  className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${title1Option === "Product Name"
                                    ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                    : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                    }`}
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Product Name
                                </button>
                                {/* Product Code */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTitle1Option("Product Code");
                                    if (typeof window !== 'undefined') {
                                      localStorage.setItem('barcode_title1_option', 'Product Code');
                                    }
                                  }}
                                  className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${title1Option === "Product Code"
                                    ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                    : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                    }`}
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Product Code
                                </button>
                              </div>
                            </div>

                            {/* Title 1 Font Size */}
                            <div className="flex flex-col gap-2 mt-4">
                              <label
                                className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                style={{ fontFamily: "DM Sans" }}
                              >
                                Font Size (optional)
                              </label>
                              <div className="flex items-center gap-4">
                                <input
                                  type="number"
                                  value={title1Size}
                                  onChange={(e) => setTitle1Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-32 h-11 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                                <span className="text-sm text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>
                                  Set to 0 to use system defaults
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title21}
                            onChange={() => setTitle21(!title21)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 2
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 2 is enabled */}
                        {title21 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title21Column}
                                    onChange={(e) => setTitle21Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title21Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title21Size}
                                  onChange={(e) => setTitle21Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title22}
                            onChange={() => setTitle22(!title22)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 3
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 3 is enabled */}
                        {title22 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title22Column}
                                    onChange={(e) => setTitle22Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title22Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title22Size}
                                  onChange={(e) => setTitle22Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title23}
                            onChange={() => setTitle23(!title23)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 4
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 4 is enabled */}
                        {title23 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title23Column}
                                    onChange={(e) => setTitle23Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title23Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title23Size}
                                  onChange={(e) => setTitle23Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title31}
                            onChange={() => setTitle31(!title31)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 5
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 5 is enabled */}
                        {title31 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title31Column}
                                    onChange={(e) => setTitle31Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title31Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title31Size}
                                  onChange={(e) => setTitle31Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title32}
                            onChange={() => setTitle32(!title32)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 6
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 6 is enabled */}
                        {title32 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title32Column}
                                    onChange={(e) => setTitle32Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title32Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title32Size}
                                  onChange={(e) => setTitle32Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-6">
                          <Switcher1
                            checked={title33}
                            onChange={() => setTitle33(!title33)}
                            size="sm"
                            className="mt-1"
                          />
                          <div className="flex-1 flex flex-col gap-2">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Title 7
                            </p>
                            <p
                              className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              final price of each item after all adjustments and discount.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown when Title 7 is enabled */}
                        {title33 && (
                          <div className="ml-[52px] flex flex-col gap-2">
                            <div className="flex gap-4 items-end">
                              <div className="flex-1 flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Select a column
                                </label>
                                <div className="relative">
                                  <select
                                    value={title33Column}
                                    onChange={(e) => setTitle33Column(e.target.value)}
                                    className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 pr-10 text-base text-[#1E293B] appearance-none outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    <option value="" disabled>
                                      Select the column from the list
                                    </option>
                                    {getAvailableOptions(title33Column).map((option) => (
                                      <option key={option} value={option}>
                                        {option}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                                </div>
                              </div>
                              <div className="w-[120px] flex flex-col gap-2">
                                <label
                                  className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                                  style={{ fontFamily: "DM Sans" }}
                                >
                                  Font Size
                                </label>
                                <input
                                  type="number"
                                  value={title33Size}
                                  onChange={(e) => setTitle33Size(e.target.value)}
                                  placeholder="0 (Auto)"
                                  className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-5 text-base text-[#1E293B] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                  style={{ fontFamily: "DM Sans" }}
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-start gap-6">
                        <Switcher1
                          checked={billCostCode}
                          onChange={() => setBillCostCode(!billCostCode)}
                          size="sm"
                          className="mt-1"
                        />
                        <div className="flex-1 flex flex-col gap-2">
                          <p
                            className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                          >
                            Bill Cost Code
                          </p>
                          <p
                            className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans" }}
                          >
                            final price of each item after all adjustments and discount.
                          </p>
                        </div>
                      </div>

                      {/* Bill Cost Code Input Fields - Only show when enabled */}
                      {billCostCode && (
                        <div className="ml-[52px] flex flex-col gap-4">
                          {/* Number Input Fields */}
                          <div className="flex flex-col gap-3">
                            <div className="flex gap-2 justify-start">
                              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                                <div key={num} className="flex flex-col items-center gap-1">
                                  <span
                                    className="text-sm font-semibold text-[#000000]"
                                    style={{ fontFamily: "DM Sans" }}
                                  >
                                    {num}
                                  </span>
                                  <input
                                    type="text"
                                    value={billCodeProperties[num.toString()] || ""}
                                    onChange={(e) => {
                                      const value = e.target.value.slice(0, 1).toUpperCase(); // Only allow single character and capitalize
                                      if (value && !/^[A-Z]$/.test(value)) return; // Only allow uppercase A-Z
                                      setBillCodeProperties((prev) => ({
                                        ...prev,
                                        [num.toString()]: value,
                                      }));
                                    }}
                                    className="w-10 h-10 rounded-lg border border-[#4F46E5] px-2 text-center text-base font-semibold text-[#000000] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                                    style={{ fontFamily: "DM Sans" }}
                                    maxLength={1}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Applicable To Options */}
                          <div className="flex flex-col gap-3">
                            <p
                              className="text-base font-semibold text-[#000000] leading-4 tracking-[-0.02em]"
                              style={{ fontFamily: "DM Sans" }}
                            >
                              Applicable to
                            </p>
                            <div className="flex flex-wrap gap-3">
                              <button
                                type="button"
                                onClick={() => setApplicableTo("prate")}
                                className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${applicableTo === "prate"
                                  ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                  : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                  }`}
                                style={{ fontFamily: "DM Sans" }}
                              >
                                P.Rate
                              </button>
                              <button
                                type="button"
                                onClick={() => setApplicableTo("cost")}
                                className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${applicableTo === "cost"
                                  ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                  : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                  }`}
                                style={{ fontFamily: "DM Sans" }}
                              >
                                Cost
                              </button>
                              <button
                                type="button"
                                onClick={() => setApplicableTo("srate")}
                                className={`px-6 py-3 rounded-lg text-base font-bold transition-all duration-200 ${applicableTo === "srate"
                                  ? "bg-[#4F46E5]/70 text-white border-2 border-[#4F46E5] shadow-sm"
                                  : "bg-white text-[#4F46E5] border-1 border-[#4F46E5] hover:bg-gray-50"
                                  }`}
                                style={{ fontFamily: "DM Sans" }}
                              >
                                S.Rate
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="w-px bg-[#94A3B8]/60" />

                  {/* Right Column - Preview */}
                  <div className="w-[469px] flex flex-col gap-8">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-2">
                        <h3
                          className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                        >
                          Preview
                        </h3>
                        <p
                          className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Description if any
                        </p>
                      </div>
                      {/* Barcode Preview */}
                      {barcodeEnabled ? (
                        <div className="w-full min-h-[283px] flex items-center justify-center">
                          <BarcodePreview
                            barcodeValue={getBarcodeFormat()}
                            showTitle1={title1}
                            showTitle21={title21}
                            showTitle22={title22}
                            showTitle23={title23}
                            showTitle31={title31}
                            showTitle32={title32}
                            showTitle33={title33}
                            showBillCostCode={billCostCode}
                            title1Input={title1Option || (typeof window !== 'undefined' ? localStorage.getItem('barcode_title1_option') || '' : '') || ''}
                            title21Column={title21Column}
                            title22Column={title22Column}
                            title23Column={title23Column}
                            title31Column={title31Column}
                            title32Column={title32Column}
                            title33Column={title33Column}
                            marginTop={parseFloat(marginTop) || 0}
                            marginBottom={parseFloat(marginBottom) || 0}
                            marginLeft={parseFloat(marginLeft) || 0}
                            marginRight={parseFloat(marginRight) || 0}
                            orientation={orientation}
                            leftMarginTop={parseFloat(leftMarginTop) || 0}
                            leftMarginBottom={parseFloat(leftMarginBottom) || 0}
                            leftMarginLeft={parseFloat(leftMarginLeft) || 0}
                            leftMarginRight={parseFloat(leftMarginRight) || 0}
                            rightMarginTop={parseFloat(rightMarginTop) || 0}
                            rightMarginBottom={parseFloat(rightMarginBottom) || 0}
                            rightMarginLeft={parseFloat(rightMarginLeft) || 0}
                            rightMarginRight={parseFloat(rightMarginRight) || 0}
                            fontSizeBase={parseFloat(fontSizeBase) || 9}
                            fontSizeMin={parseFloat(fontSizeMin) || 7}
                            billCodeProperties={billCodeProperties}
                            horizontalGap={parseFloat(horizontalGap) || 0}
                            applicableTo={applicableTo}
                            size1={parseFloat(title1Size) || 0}
                            size2={parseFloat(title21Size) || 0}
                            size3={parseFloat(title22Size) || 0}
                            size4={parseFloat(title23Size) || 0}
                            size5={parseFloat(title31Size) || 0}
                            size6={parseFloat(title32Size) || 0}
                            size7={parseFloat(title33Size) || 0}
                            labelWidth={parseFloat(stickerWidth) || 38}
                            labelHeight={parseFloat(stickerHeight) || 20}
                          />
                        </div>
                      ) : (
                        <div className="w-full h-[283px] border border-[#000000]/60 rounded-lg bg-white flex items-center justify-center">
                          <p className="text-sm text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>
                            Enable Barcode to see preview
                          </p>
                        </div>
                      )}
                      <p
                        className="text-xl font-bold text-[#1E293B] tracking-[-0.02em] transition-all duration-300"
                        style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                      >
                        Barcode Format : {getBarcodeFormat()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Barcode Print Settings Content ── */}
            <div
              className={`transition-all duration-500 ease-in-out ${activeTab === "print"
                ? "opacity-100 translate-x-0 pointer-events-auto relative z-10"
                : "opacity-0 translate-x-4 pointer-events-none absolute inset-0 w-full z-0"
                }`}
            >
              <div className="flex gap-8">
                {/* Left Column – Controls */}
                <div className="flex-1 flex flex-col gap-8 max-h-[485px] overflow-y-auto pr-4">

                  {/* ── Sticker Orientation ── */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      <h3
                        className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                      >
                        Sticker Orientation
                      </h3>
                      <div className="w-full h-px bg-[#94A3B8]/60" />
                    </div>

                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => setOrientation("single")}
                        className={`flex-1 h-12 rounded-[14px] font-semibold transition-all duration-200 ${orientation === "single"
                          ? "bg-[#4F46E5] text-white shadow-md"
                          : "bg-[rgba(217,217,217,0.16)] text-[#1E293B] hover:bg-[rgba(217,217,217,0.26)]"
                          }`}
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Single Sided
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrientation("double")}
                        className={`flex-1 h-12 rounded-[14px] font-semibold transition-all duration-200 ${orientation === "double"
                          ? "bg-[#4F46E5] text-white shadow-md"
                          : "bg-[rgba(217,217,217,0.16)] text-[#1E293B] hover:bg-[rgba(217,217,217,0.26)]"
                          }`}
                        style={{ fontFamily: "DM Sans" }}
                      >
                        Double Sided
                      </button>
                    </div>
                  </div>

                  {/* ── Sticker Dimensions ── */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      <h3
                        className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                      >
                        Sticker Dimensions
                      </h3>
                      <div className="w-full h-px bg-[#94A3B8]/60" />
                    </div>

                    <div className="flex gap-4">
                      {/* Sticker Width */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Sticker Width (mm)
                        </label>
                        <input
                          type="number"
                          value={stickerWidth}
                          onChange={(e) => setStickerWidth(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="10"
                          max="200"
                          placeholder="e.g. 38"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>

                      {/* Sticker Height */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Sticker Height (mm)
                        </label>
                        <input
                          type="number"
                          value={stickerHeight}
                          onChange={(e) => setStickerHeight(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="10"
                          max="200"
                          placeholder="e.g. 20"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* ── Page / Layout ── */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      <h3
                        className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                      >
                        Page Layout
                      </h3>
                      <div className="w-full h-px bg-[#94A3B8]/60" />
                    </div>

                    <div className="flex gap-4">
                      {/* Page Width */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Page / Roll Width (mm)
                        </label>
                        <input
                          type="number"
                          value={pageWidth}
                          onChange={(e) => setPageWidth(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="20"
                          max="500"
                          placeholder="e.g. 85"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>

                      {/* Stickers Per Row */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Stickers Per Row
                        </label>
                        <input
                          type="number"
                          value={stickersPerRow}
                          onChange={(e) => setStickersPerRow(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="1"
                          max="10"
                          placeholder="e.g. 2"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>
                    </div>

                    <div className="flex gap-4">
                      {/* Horizontal Gap */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Horizontal Gap (mm)
                        </label>
                        <input
                          type="number"
                          value={horizontalGap}
                          onChange={(e) => setHorizontalGap(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="0"
                          max="50"
                          placeholder="0"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>

                      {/* Vertical Gap */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          Vertical Gap (mm)
                        </label>
                        <input
                          type="number"
                          value={verticalGap}
                          onChange={(e) => setVerticalGap(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="0"
                          max="50"
                          placeholder="0"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* ── Page Layout Margins ── */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      <h3
                        className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                      >
                        {orientation === "double" ? "Global Sticker Margins" : "Sticker Margins"}
                      </h3>
                      <div className="w-full h-px bg-[#94A3B8]/60" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Top Margin */}
                      <div className="flex flex-col gap-1">
                        <label className="text-base font-semibold text-[#1E293B]">Margin Top (mm)</label>
                        <input
                          type="number"
                          value={marginTop}
                          onChange={(e) => setMarginTop(e.target.value)}
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6"
                        />
                      </div>
                      {/* Bottom Margin */}
                      <div className="flex flex-col gap-1">
                        <label className="text-base font-semibold text-[#1E293B]">Margin Bottom (mm)</label>
                        <input
                          type="number"
                          value={marginBottom}
                          onChange={(e) => setMarginBottom(e.target.value)}
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6"
                        />
                      </div>
                      {/* Left Margin */}
                      <div className="flex flex-col gap-1">
                        <label className="text-base font-semibold text-[#1E293B]">Margin Left (mm)</label>
                        <input
                          type="number"
                          value={marginLeft}
                          onChange={(e) => setMarginLeft(e.target.value)}
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6"
                        />
                      </div>
                      {/* Right Margin */}
                      <div className="flex flex-col gap-1">
                        <label className="text-base font-semibold text-[#1E293B]">Margin Right (mm)</label>
                        <input
                          type="number"
                          value={marginRight}
                          onChange={(e) => setMarginRight(e.target.value)}
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6"
                        />
                      </div>
                    </div>
                  </div>

                  {orientation === "double" && (
                    <>
                      {/* ── Left Column Margins ── */}
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-4">
                          <h3 className="text-lg font-semibold text-[#000000]">Left Column Margins</h3>
                          <div className="w-full h-px bg-[#94A3B8]/60" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Top (mm)</label>
                            <input type="number" value={leftMarginTop} onChange={(e) => setLeftMarginTop(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Bottom (mm)</label>
                            <input type="number" value={leftMarginBottom} onChange={(e) => setLeftMarginBottom(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Left (mm)</label>
                            <input type="number" value={leftMarginLeft} onChange={(e) => setLeftMarginLeft(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Right (mm)</label>
                            <input type="number" value={leftMarginRight} onChange={(e) => setLeftMarginRight(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                        </div>
                      </div>

                      {/* ── Right Column Margins ── */}
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-4">
                          <h3 className="text-lg font-semibold text-[#000000]">Right Column Margins</h3>
                          <div className="w-full h-px bg-[#94A3B8]/60" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Top (mm)</label>
                            <input type="number" value={rightMarginTop} onChange={(e) => setRightMarginTop(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Bottom (mm)</label>
                            <input type="number" value={rightMarginBottom} onChange={(e) => setRightMarginBottom(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Left (mm)</label>
                            <input type="number" value={rightMarginLeft} onChange={(e) => setRightMarginLeft(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-base font-semibold text-[#1E293B]">Right (mm)</label>
                            <input type="number" value={rightMarginRight} onChange={(e) => setRightMarginRight(e.target.value)} className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6" />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* ── Font Sizes ── */}
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      <h3
                        className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                        style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                      >
                        Font Size
                      </h3>
                      <div className="w-full h-px bg-[#94A3B8]/60" />
                    </div>

                    {/* Font size mode */}
                    <div className="flex flex-col gap-2">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="radio"
                          name="fontSizeMode"
                          value="dynamic"
                          checked={fontSizeMode === "dynamic"}
                          onChange={() => setFontSizeMode("dynamic")}
                          className="sr-only"
                        />
                        <div
                          className={`w-5 h-5 rounded-[10px] border-2 flex items-center justify-center transition-all duration-200 ${fontSizeMode === "dynamic"
                            ? "border-[#059669]"
                            : "border-[#667085] group-hover:border-[#059669]/50"
                            }`}
                        >
                          {fontSizeMode === "dynamic" && (
                            <div className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                          )}
                        </div>
                        <span
                          className={`text-base font-medium transition-colors duration-200 ${fontSizeMode === "dynamic" ? "text-[#344054]" : "text-[#667085]"
                            }`}
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Dynamic (scales with text length)
                        </span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="radio"
                          name="fontSizeMode"
                          value="fixed"
                          checked={fontSizeMode === "fixed"}
                          onChange={() => setFontSizeMode("fixed")}
                          className="sr-only"
                        />
                        <div
                          className={`w-5 h-5 rounded-[10px] border-2 flex items-center justify-center transition-all duration-200 ${fontSizeMode === "fixed"
                            ? "border-[#059669]"
                            : "border-[#667085] group-hover:border-[#059669]/50"
                            }`}
                        >
                          {fontSizeMode === "fixed" && (
                            <div className="w-2.5 h-2.5 rounded-full bg-[#047857]" />
                          )}
                        </div>
                        <span
                          className={`text-base font-medium transition-colors duration-200 ${fontSizeMode === "fixed" ? "text-[#344054]" : "text-[#667085]"
                            }`}
                          style={{ fontFamily: "DM Sans" }}
                        >
                          Fixed size
                        </span>
                      </label>
                    </div>

                    <div className="flex gap-4">
                      {/* Base font size */}
                      <div className="flex flex-col gap-1 flex-1">
                        <label
                          className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                          style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                        >
                          {fontSizeMode === "dynamic" ? "Base Font Size (px)" : "Font Size (px)"}
                        </label>
                        <input
                          type="number"
                          value={fontSizeBase}
                          onChange={(e) => setFontSizeBase(e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          min="6"
                          max="32"
                          placeholder="e.g. 9"
                          className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                          style={{ fontFamily: "DM Sans" }}
                        />
                        <p className="text-xs text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>
                          {fontSizeMode === "dynamic" ? "Used for short text (≤ 14 chars)" : "Applied to all title text"}
                        </p>
                      </div>

                      {/* Min font size – only shown for dynamic mode */}
                      {fontSizeMode === "dynamic" && (
                        <div className="flex flex-col gap-1 flex-1">
                          <label
                            className="text-base font-semibold text-[#1E293B] tracking-[-0.02em]"
                            style={{ fontFamily: "DM Sans", lineHeight: "1.302em" }}
                          >
                            Min Font Size (px)
                          </label>
                          <input
                            type="number"
                            value={fontSizeMin}
                            onChange={(e) => setFontSizeMin(e.target.value)}
                            onWheel={(e) => e.currentTarget.blur()}
                            min="4"
                            max="20"
                            placeholder="e.g. 7"
                            className="w-full h-12 rounded-[14px] bg-[rgba(217,217,217,0.16)] px-6 text-base text-[#1E293B] placeholder:text-[#94A3B8] outline-none transition-all duration-200 focus:ring-2 focus:ring-[#4F46E5]/20"
                            style={{ fontFamily: "DM Sans" }}
                          />
                          <p className="text-xs text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>
                            Used for long text (≥ 30 chars)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="w-px bg-[#94A3B8]/60" />

                {/* Right Column – Live Preview */}
                <div className="w-[469px] flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <h3
                      className="text-lg font-semibold text-[#000000] tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans", lineHeight: "0.889em" }}
                    >
                      Size Preview
                    </h3>
                    <p
                      className="text-sm text-[#94A3B8] leading-4 tracking-[-0.02em]"
                      style={{ fontFamily: "DM Sans" }}
                    >
                      Visual representation at 3× scale
                    </p>
                  </div>

                  {/* Sticker visual preview */}
                  {(() => {
                    const wMm = Math.max(5, parseFloat(stickerWidth) || 38);
                    const hMm = Math.max(5, parseFloat(stickerHeight) || 20);
                    // render at 3px per mm so it's visible in the panel
                    const scale = 3;
                    const wPx = wMm * scale;
                    const hPx = hMm * scale;
                    const perRow = Math.max(1, parseInt(stickersPerRow) || 2);
                    const pgW = Math.max(wMm, parseFloat(pageWidth) || 85);
                    const userHGap = parseFloat(horizontalGap) || 0;
                    const userVGap = parseFloat(verticalGap) || 0;
                    const mLeft = parseFloat(marginLeft) || 0;
                    const mRight = parseFloat(marginRight) || 0;
                    const mLeftPx = mLeft * scale;
                    const mRightPx = mRight * scale;
                    const innerW = pgW - mLeft - mRight;

                    const autoGap = perRow > 1 ? Math.max(0, (innerW - wMm * perRow) / (perRow - 1)) : 0;
                    const hGapMm = userHGap || autoGap;
                    const gapPx = hGapMm * scale;
                    const pgWpx = pgW * scale;
                    const clampedPgWpx = Math.min(pgWpx, 420); // cap for panel
                    const displayScale = clampedPgWpx / pgWpx;

                    return (
                      <div className="flex flex-col gap-4">
                        {/* Sticker card */}
                        <div
                          className="relative bg-white border-2 border-dashed border-[#4F46E5]/50 rounded-lg flex items-stretch overflow-hidden"
                          style={{
                            width: `${wPx}px`,
                            height: `${hPx}px`,
                            minWidth: `${wPx}px`,
                            fontFamily: "DM Sans",
                            padding: `${(parseFloat(marginTop) || 0) * scale}px ${(parseFloat(marginRight) || 0) * scale}px ${(parseFloat(marginBottom) || 0) * scale}px ${(parseFloat(marginLeft) || 0) * scale}px`,
                            boxSizing: "border-box",
                          }}
                        >
                          {orientation === "double" ? (
                            <>
                              {/* Left column preview */}
                              <div
                                style={{
                                  flex: 1,
                                  display: "flex",
                                  flexDirection: "column",
                                  justifyContent: "center",
                                  gap: "2px",
                                  borderRight: "1px dashed #94A3B8/40",
                                  padding: `${(parseFloat(leftMarginTop) || 0) * scale}px ${(parseFloat(leftMarginRight) || 0) * scale}px ${(parseFloat(leftMarginBottom) || 0) * scale}px ${(parseFloat(leftMarginLeft) || 0) * scale}px`,
                                  overflow: "hidden"
                                }}
                              >
                                <div style={{ height: "4px", width: "80%", background: "#000000", opacity: 0.1, borderRadius: "1px" }} />
                                <div style={{ height: "6px", width: "60%", background: "#000000", opacity: 0.2, borderRadius: "1px" }} />
                                <div style={{ height: "4px", width: "40%", background: "#000000", opacity: 0.1, borderRadius: "1px" }} />
                              </div>
                              {/* Right column preview */}
                              <div
                                style={{
                                  flex: 1,
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: `${(parseFloat(rightMarginTop) || 0) * scale}px ${(parseFloat(rightMarginRight) || 0) * scale}px ${(parseFloat(rightMarginBottom) || 0) * scale}px ${(parseFloat(rightMarginLeft) || 0) * scale}px`,
                                  overflow: "hidden"
                                }}
                              >
                                <div
                                  style={{
                                    width: "90%",
                                    height: `${Math.max(8, hPx * 0.3)}px`,
                                    background: "repeating-linear-gradient(90deg,#000 0px,#000 1.5px,#fff 1.5px,#fff 3px)",
                                    borderRadius: "1px"
                                  }}
                                />
                                <div style={{ fontSize: "6px", fontWeight: 700, color: "#1E293B", marginTop: "1px" }}>1234567</div>
                              </div>
                            </>
                          ) : (
                            <div className="w-full flex flex-col items-center justify-center">
                              {/* Barcode dummy */}
                              <div
                                style={{
                                  width: "80%",
                                  height: `${Math.max(8, hPx * 0.4)}px`,
                                  background: "repeating-linear-gradient(90deg,#000 0px,#000 2px,#fff 2px,#fff 4px)",
                                  borderRadius: "1px",
                                }}
                              />
                              <div
                                style={{
                                  fontSize: `${Math.max(fontSizeMode === "fixed" ? parseFloat(fontSizeBase) || 9 : parseFloat(fontSizeMin) || 7, 6)}px`,
                                  color: "#1E293B",
                                  marginTop: "2px",
                                  letterSpacing: "0.05em",
                                  fontWeight: 700,
                                }}
                              >
                                1234567890
                              </div>
                            </div>
                          )}
                          {/* dimension label */}
                          <div
                            style={{
                              position: "absolute",
                              bottom: "-20px",
                              left: "50%",
                              transform: "translateX(-50%)",
                              fontSize: "10px",
                              color: "#64748B",
                              whiteSpace: "nowrap",
                              fontFamily: "DM Sans",
                            }}
                          >
                            {wMm} mm × {hMm} mm
                          </div>
                        </div>

                        {/* Page row layout */}
                        <div className="mt-8 flex flex-col gap-2">
                          <p className="text-sm font-semibold text-[#1E293B]" style={{ fontFamily: "DM Sans" }}>
                            Row layout on {pgW} mm page
                          </p>
                          <div
                            className="relative bg-[#F9F9F9] border border-[#94A3B8]/40 rounded-lg overflow-x-auto"
                            style={{ padding: "8px" }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "flex-end",
                                gap: `${gapPx * displayScale}px`,
                                width: `${clampedPgWpx}px`,
                                paddingLeft: `${mLeftPx * displayScale}px`,
                                paddingRight: `${mRightPx * displayScale}px`,
                              }}
                            >
                              {Array.from({ length: perRow }).map((_, i) => (
                                <div
                                  key={i}
                                  style={{
                                    width: `${wPx * displayScale}px`,
                                    height: `${hPx * displayScale}px`,
                                    background: "white",
                                    border: "1.5px dashed #4F46E5",
                                    borderRadius: "3px",
                                    flexShrink: 0,
                                    display: "flex",
                                    alignItems: "stretch",
                                    overflow: "hidden"
                                  }}
                                >
                                  {orientation === "double" ? (
                                    <>
                                      <div style={{ flex: 1, borderRight: "1px dashed #94A3B8/40", background: "#fdfdfd" }} />
                                      <div style={{ flex: 1, background: "#ffffff" }} />
                                    </>
                                  ) : (
                                    <div className="w-full flex items-center justify-center text-[8px] text-gray-400 font-bold opacity-30 select-none">
                                      STK
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>
                            {perRow} sticker{perRow !== 1 ? "s" : ""} · H-gap: {hGapMm.toFixed(1)} mm · V-gap: {userVGap.toFixed(1)} mm
                          </p>
                        </div>

                        {/* Summary chips */}
                        <div className="flex flex-wrap gap-2 mt-2">
                          {[
                            { label: "Width", val: `${wMm} mm` },
                            { label: "Height", val: `${hMm} mm` },
                            { label: "Per row", val: stickersPerRow || "2" },
                            { label: "Page width", val: `${pgW} mm` },
                            { label: fontSizeMode === "dynamic" ? "Base font" : "Font", val: `${fontSizeBase || 9} px` },
                            ...(fontSizeMode === "dynamic" ? [{ label: "Min font", val: `${fontSizeMin || 7} px` }] : []),
                          ].map(({ label, val }) => (
                            <div
                              key={label}
                              className="flex flex-col items-center px-3 py-2 rounded-xl bg-[rgba(79,70,229,0.06)] border border-[rgba(79,70,229,0.15)]"
                            >
                              <span className="text-[10px] text-[#94A3B8]" style={{ fontFamily: "DM Sans" }}>{label}</span>
                              <span className="text-sm font-bold text-[#4F46E5]" style={{ fontFamily: "DM Sans" }}>{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save Settings Button */}
      {
        (activeTab === "settings" || activeTab === "print") && (
          <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-end">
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
              disabled={isSaving || isLoading}
              className="w-full sm:w-auto px-8 h-11 rounded-[27px] bg-[#4F46E5] text-white font-semibold tracking-[-0.02em] shadow-sm hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontFamily: "DM Sans" }}
            >
              {isSaving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        )
      }

      {/* Toast Notification */}
      {
        snackbar.show && (
          <div
            className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-md transition-all duration-300 ${snackbar.type === 'error'
              ? 'bg-red-50 border border-red-200 text-red-800'
              : 'bg-green-50 border border-green-200 text-green-800'
              }`}
            style={{
              fontFamily: 'DM Sans, sans-serif',
              fontSize: '14px',
              fontWeight: 500,
              maxWidth: '400px',
              minWidth: '280px',
            }}
          >
            {/* Icon */}
            <div className={`flex-shrink-0 ${snackbar.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>
              {snackbar.type === 'error' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            {/* Message */}
            <p className="flex-1">{snackbar.message}</p>
          </div>
        )
      }
    </DashboardLayout >
  );
}
