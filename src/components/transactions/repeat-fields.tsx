import { DatePicker, Select } from "@/components/ui";
import { addMonths, todayKey, type DateKey } from "@/lib/calendar";
import { formatDate } from "@/lib/format";
import { frequencies, frequencyInfo, type Frequency } from "@/lib/recurrence";

const frequencyOptions = frequencies.map((value) => ({
  value,
  label: frequencyInfo[value].label,
}));
const endOptions = [
  { value: "none", label: "Süresiz" },
  { value: "date", label: "Tarih seç" },
];

type RepeatFieldsProps = {
  /** İlk (düzenlerken sıradaki) tekrarın günü */
  date: DateKey;
  /** Boşsa işlem tekrarlanmaz */
  frequency: Frequency | "";
  onFrequencyChange: (value: Frequency | "") => void;
  endDate: DateKey | null;
  onEndDateChange: (value: DateKey | null) => void;
  /** Var olan tekrar düzenleniyor: "Tekrarlanmaz" seçilemez */
  isEditing: boolean;
  errors: { frequency?: string; endDate?: string };
};

/** İşlem formunun tekrar bölümü: sıklık ve isteğe bağlı bitiş */
export function RepeatFields({
  date,
  frequency,
  onFrequencyChange,
  endDate,
  onEndDateChange,
  isEditing,
  errors,
}: RepeatFieldsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        id="entry-frequency"
        name="frequency"
        label="Tekrar"
        value={frequency}
        onValueChange={(value) => onFrequencyChange(value as Frequency | "")}
        options={
          isEditing ? frequencyOptions : [{ value: "", label: "Tekrarlanmaz" }, ...frequencyOptions]
        }
        error={errors.frequency}
        className={frequency ? "min-w-0" : "col-span-2"}
      />
      {frequency && (
        <Select
          id="entry-end"
          label="Bitiş"
          value={endDate ? "date" : "none"}
          onValueChange={(value) => onEndDateChange(value === "date" ? addMonths(date, 12) : null)}
          options={endOptions}
          className="min-w-0"
        />
      )}
      {frequency && endDate && (
        <DatePicker
          id="entry-end-date"
          name="endDate"
          label="Son tarih"
          value={endDate}
          onValueChange={onEndDateChange}
          min={date}
          max={addMonths(todayKey(), 12 * 30)}
          error={errors.endDate}
          className="col-span-2"
        />
      )}
      {frequency && (
        <p className="text-muted col-span-2 -mt-1.5 text-xs">
          {isEditing
            ? "Değişiklik sıradaki tekrardan başlar; eklenmiş işlemler aynı kalır."
            : date > todayKey()
              ? `İlk işlem ${formatDate(date, "long")} günü kendiliğinden eklenir.`
              : "Bugüne kadarkiler şimdi, sonrakiler günü gelince kendiliğinden eklenir."}
        </p>
      )}
    </div>
  );
}
