
import { useEffect, useState } from "react";
import {
  Layout,
  Card,
  Row,
  Col,
  Typography,
  Table,
  Tag,
  Button,
  Spin,
  Statistic,
  message,
  Space,
} from "antd";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  WalletOutlined,
  UserOutlined,
  LogoutOutlined,
  DownloadOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function CustomerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [branding, setBranding] = useState({ bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);

    try {
      const [response, brandingResponse] = await Promise.all([
        api.get("/transactions/my"),
        api.get("/management/branding"),
      ]);

      setTransactions(response.data.transactions || []);
      setBranding(brandingResponse.data.branding || { bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });

      // Customer profile is fetched separately in the next backend step.
      const profileResponse = await api.get("/management/my-profile");
      setCustomer(profileResponse.data.customer);
    } catch (error) {
      console.error("Customer dashboard error:", error);
      message.error(
        error.response?.data?.message ||
        "Unable to load customer account."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedUser = JSON.parse(
      localStorage.getItem("user") || "null"
    );

    setUser(savedUser);
    fetchData();
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const headers = [
      "Reference Number",
      "Type",
      "Amount",
      "Previous Balance",
      "New Balance",
      "Description",
      "Date",
    ];

    const rows = transactions.map((transaction) => [
      transaction.referenceNumber,
      transaction.type,
      transaction.amount,
      transaction.previousBalance,
      transaction.newBalance,
      transaction.description || "",
      new Date(transaction.createdAt).toLocaleString("en-IN"),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SmartBank_Transaction_Statement.csv";
    link.click();

    URL.revokeObjectURL(url);
  };


const handleDownloadPDF = () => {
    const pdfCurrency = (value) =>
  `INR ${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const doc = new jsPDF();

  // Bank heading
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text(branding.bankName || "GULLAK", 105, 20, { align: "center" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(branding.tagline || "", 105, 26, { align: "center" });

  doc.setFontSize(14);
  doc.text("ACCOUNT TRANSACTION STATEMENT", 105, 30, {
    align: "center",
  });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");

  doc.text(`Customer Name: ${customer?.user?.name || user?.name || ""}`, 14, 45);
  doc.text(`Account Number: ${customer?.accountNumber || ""}`, 14, 52);
  doc.text(`Account Type: ${customer?.accountType || ""}`, 14, 59);
  doc.text(`Email: ${customer?.user?.email || user?.email || ""}`, 14, 66);
  doc.text(`Account Status: ${customer?.status || ""}`, 14, 73);
  doc.text(`Available Balance: ${pdfCurrency(customer?.balance)}`, 14, 80);
  doc.text(`Statement Date: ${new Date().toLocaleDateString("en-IN")}`, 14, 87);

  // Transaction table
  autoTable(doc, {
    startY: 104,
    head: [[
      "Reference Number",
      "Type",
      "Amount",
      "Previous Balance",
      "New Balance",
      "Date",
    ]],
    body: transactions.map((t) => [
      t.referenceNumber,
      t.type,
      pdfCurrency(t.amount),
      pdfCurrency(t.previousBalance),
      pdfCurrency(t.newBalance),
      new Date(t.createdAt).toLocaleDateString("en-IN"),
    ]),
    styles: {
      fontSize: 8,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [31, 78, 121],
    },
    theme: "grid",
  });

  const finalY = doc.lastAutoTable.finalY || 100;

  doc.setFontSize(10);
  doc.text(
    "This is a computer-generated account statement.",
    14,
    finalY + 15
  );

  doc.save("SmartBank_Account_Statement.pdf");
};

  const columns = [
    {
      title: "Reference Number",
      dataIndex: "referenceNumber",
      key: "referenceNumber",
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (type) => (
        <Tag color={type === "Credit" ? "green" : "red"}>
          {type}
        </Tag>
      ),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: currency,
    },
    {
      title: "Previous Balance",
      dataIndex: "previousBalance",
      key: "previousBalance",
      render: currency,
    },
    {
      title: "New Balance",
      dataIndex: "newBalance",
      key: "newBalance",
      render: currency,
    },
    {
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date ? new Date(date).toLocaleString("en-IN") : "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "Success" ? "green" : "red"}>
          {status}
        </Tag>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div style={{ padding: 40 }}>
        <Title level={3}>Customer profile unavailable</Title>
        <Text>
          The customer profile API needs to be configured.
        </Text>
        <Button onClick={fetchData} style={{ marginTop: 15 }}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <Layout style={{ minHeight: "100vh", background: "#f4f6fa" }}>
    
<Header
  style={{
    background: "#ffffff",
    height: 80,
    minHeight: 80,
    lineHeight: "normal",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 30px",
    boxSizing: "border-box",
  }}
>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      minWidth: 0,
    }}
  >
    {branding.logo && (
      <img
        src={branding.logo}
        alt="Bank logo"
        style={{
          width: 54,
          height: 54,
          objectFit: "contain",
          flexShrink: 0,
        }}
      />
    )}

    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div
        style={{
          fontSize: 25,
          fontWeight: 700,
          lineHeight: 1.2,
          color: "#111827",
          margin: 0,
        }}
      >
        {branding.bankName || "GULLAK"}
      </div>

      <div
        style={{
          fontSize: 12,
          lineHeight: 1.4,
          color: "#8c8c8c",
          marginTop: 3,
        }}
      >
        {branding.tagline || ""}
      </div>
    </div>
  </div>

  <Space>
    <Text strong>{user?.name || "Customer"}</Text>
    <Button danger icon={<LogoutOutlined />} onClick={logout}>
      Logout
    </Button>
  </Space>
</Header>


      <Content style={{ padding: 25 }}>
        <Title level={2}>My Account</Title>
        <Text type="secondary">
          Welcome, {user?.name || "Customer"}
        </Text>

        <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="Available Balance"
                value={customer.balance || 0}
                precision={2}
                prefix="₹"
                valueStyle={{ color: "#1677ff" }}
              />
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="Account Number"
                value={customer.accountNumber || "-"}
                valueStyle={{ fontSize: 21 }}
              />
            </Card>
          </Col>

          <Col xs={24} md={8}>
            <Card>
              <Statistic
                title="Total Transactions"
                value={transactions.length}
                prefix={<WalletOutlined />}
              />
            </Card>
          </Col>
        </Row>

        <Card title="Account Information" style={{ marginTop: 25 }}>
          <Row gutter={[20, 20]}>
            <Col xs={24} md={12}>
              <Text type="secondary">Full Name</Text>
              <Title level={5}>{customer.user?.name || user?.name}</Title>
            </Col>

            <Col xs={24} md={12}>
              <Text type="secondary">Email</Text>
              <Title level={5}>{customer.user?.email || user?.email}</Title>
            </Col>

            <Col xs={24} md={12}>
              <Text type="secondary">Phone</Text>
              <Title level={5}>{customer.phone}</Title>
            </Col>

            <Col xs={24} md={12}>
              <Text type="secondary">Account Type</Text>
              <Title level={5}>{customer.accountType}</Title>
            </Col>

            <Col xs={24} md={12}>
              <Text type="secondary">Address</Text>
              <Title level={5}>{customer.address}</Title>
            </Col>

            <Col xs={24} md={12}>
              <Text type="secondary">Account Status</Text>
              <br />
              <Tag
                color={
                  customer.status === "Active"
                    ? "green"
                    : customer.status === "Blocked"
                    ? "red"
                    : "orange"
                }
              >
                {customer.status}
              </Tag>
            </Col>
          </Row>
        </Card>

        <Card
          title="My Transaction History"
          style={{ marginTop: 25 }}
          extra={
         <Space wrap>
  <Button
    icon={<DownloadOutlined />}
    onClick={handleDownload}
  >
    Download CSV
  </Button>

  <Button
    type="primary"
    icon={<DownloadOutlined />}
    onClick={handleDownloadPDF}
  >
    Download PDF
  </Button>

  <Button
    icon={<PrinterOutlined />}
    onClick={handlePrint}
  >
    Print
  </Button>
</Space>
          }
        >
          <Table
            columns={columns}
            dataSource={transactions}
            rowKey="_id"
            pagination={{ pageSize: 8 }}
            scroll={{ x: 950 }}
          />
        </Card>
      </Content>
    </Layout>
  );
}

export default CustomerDashboard;
