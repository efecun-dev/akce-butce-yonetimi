import { describe, expect, it } from "vitest";
import { invitationEmail } from "./invitation-email";

const base = {
  workspaceName: "Ev bütçesi",
  inviterName: "Efe",
  roleLabel: "Üye",
  link: "http://localhost:3000/davet/abc",
  expiresLabel: "29 Aralık 2026",
};

describe("invitationEmail", () => {
  it("konu, düz metin ve HTML'de bağlantı ve alan adı bulunur", () => {
    const mail = invitationEmail(base);
    expect(mail.subject).toContain("Ev bütçesi");
    expect(mail.text).toContain(base.link);
    expect(mail.text).toContain("üye olarak");
    expect(mail.html).toContain(`href="${base.link}"`);
  });

  it("alan ve kişi adlarındaki HTML kaçışlanır", () => {
    const mail = invitationEmail({
      ...base,
      workspaceName: "<script>x</script>",
      inviterName: 'A"B',
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("A&quot;B");
  });
});
