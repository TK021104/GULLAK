
import { useEffect, useState } from "react";
import {
  Layout,
  Card,
  Row,
  Col,
  Table,
  Button,
  Input,
  Modal,
  Form,
  Select,
  InputNumber,
  Typography,
  Tag,
  Statistic,
  message,
  Spin,
  Space,
} from "antd";
import {
  UserOutlined,
  WalletOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  LogoutOutlined,

  SearchOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function EmployeeDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [branding, setBranding] = useState({ bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState("Credit");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);

    try {
      const [customerRes, transactionRes, brandingRes] = await Promise.all([
        api.get("/management/customers"),
        api.get("/transactions"),
        api.get("/management/branding"),
      ]);

      setCustomers(customerRes.data.customers || []);
      setTransactions(transactionRes.data.transactions || []);
      setBranding(brandingRes.data.branding || { bankName: "GULLAK", tagline: "Banking Made Simple", logo: "" });
    } catch (error) {
      console.error(error);
      message.error(
        error.response?.data?.message || "Unable to load dashboard."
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

  const openTransaction = (customer, type) => {
    setSelectedCustomer(customer);
    setTransactionType(type);
    form.resetFields();
    setModalOpen(true);
  };

  const handleTransaction = async (values) => {
    if (!selectedCustomer) return;

    setSubmitting(true);

    try {
      await api.post("/transactions", {
        customerId: selectedCustomer._id,
        type: transactionType,
        amount: values.amount,
        description: values.description || `${transactionType} transaction`,
      });

      message.success(`${transactionType} completed successfully.`);
      setModalOpen(false);
      form.resetFields();
      setSelectedCustomer(null);

      await fetchData();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Transaction failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const name = customer.user?.name || "";
    const email = customer.user?.email || "";

    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      email.toLowerCase().includes(search.toLowerCase()) ||
      String(customer.accountNumber || "").includes(search)
    );
  });

  const activeCustomers = customers.filter(
    (customer) => customer.status === "Active"
  ).length;

  const totalBalance = customers.reduce(
    (sum, customer) => sum + Number(customer.balance || 0),
    0
  );

  const columns = [
    {
      title: "Customer",
      key: "name",
      render: (_, record) => (
        <div>
          <Text strong>{record.user?.name || "Unknown Customer"}</Text>
          <br />
          <Text type="secondary">{record.user?.email || "-"}</Text>
        </div>
      ),
    },
    {
      title: "Account Number",
      dataIndex: "accountNumber",
      key: "accountNumber",
    },
    {
      title: "Account Type",
      dataIndex: "accountType",
      key: "accountType",
    },
    {
      title: "Balance",
      dataIndex: "balance",
      key: "balance",
      render: (balance) => <Text strong>{currency(balance)}</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag
          color={
            status === "Active"
              ? "green"
              : status === "Blocked"
              ? "red"
              : "orange"
          }
        >
          {status}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space wrap>
          <Button
            type="primary"
            size="small"
            disabled={record.status !== "Active"}
            icon={<ArrowUpOutlined />}
            onClick={() => openTransaction(record, "Credit")}
          >
            Credit
          </Button>

          <Button
            danger
            size="small"
            disabled={record.status !== "Active"}
            icon={<ArrowDownOutlined />}
            onClick={() => openTransaction(record, "Debit")}
          >
            Debit
          </Button>
        </Space>
      ),
    },
  ];

  const transactionColumns = [
    {
      title: "Reference",
      dataIndex: "referenceNumber",
      key: "referenceNumber",
    },
    {
      title: "Customer",
      key: "customer",
      render: (_, record) =>
        record.customer?.user?.name ||
        record.customerSnapshot?.name ||
        "Deleted Customer",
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
      title: "Date",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) =>
        date ? new Date(date).toLocaleString("en-IN") : "-",
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 100 }}>
        <Spin size="large" />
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
    <Text strong>{user?.name || "Employee"}</Text>
    <Button danger icon={<LogoutOutlined />} onClick={logout}>
      Logout
    </Button>
  </Space>
</Header>


      <Content style={{ padding: 25 }}>
        <Title level={2}>Employee Dashboard</Title>
        <Text type="secondary">
          Manage customer accounts and banking transactions.
        </Text>

        <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="Total Customers"
                value={customers.length}
                prefix={<UserOutlined />}
              />
            </Card>
          </Col>

          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="Active Customers"
                value={activeCustomers}
                valueStyle={{ color: "#16a34a" }}
              />
            </Card>
          </Col>

          <Col xs={24} sm={8}>
            <Card>
              <Statistic
                title="Total Customer Balance"
                value={totalBalance}
                precision={2}
                prefix="₹"
                valueStyle={{ color: "#1677ff" }}
              />
            </Card>
          </Col>
        </Row>

        <Card
          title="Customer Accounts"
          style={{ marginTop: 25 }}
          extra={
            <Input
              placeholder="Search name, email or account number"
              prefix={<SearchOutlined />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 280 }}
              allowClear
            />
          }
        >
          <Table
            columns={columns}
            dataSource={filteredCustomers}
            rowKey="_id"
            pagination={{ pageSize: 8 }}
            scroll={{ x: 950 }}
          />
        </Card>

        <Card title="Recent Transactions" style={{ marginTop: 25 }}>
          <Table
            columns={transactionColumns}
            dataSource={[...transactions]
              .sort(
                (a, b) =>
                  new Date(b.createdAt) - new Date(a.createdAt)
              )
              .slice(0, 10)}
            rowKey="_id"
            pagination={false}
            scroll={{ x: 700 }}
          />
        </Card>
      </Content>

      <Modal
        title={`${transactionType} Money`}
        open={modalOpen}
        onCancel={() => {
          if (!submitting) {
            setModalOpen(false);
            form.resetFields();
          }
        }}
        footer={null}
        destroyOnHidden
      >
        {selectedCustomer && (
          <>
            <Card size="small" style={{ marginBottom: 20 }}>
              <Text strong>
                {selectedCustomer.user?.name}
              </Text>
              <br />
              Account: {selectedCustomer.accountNumber}
              <br />
              Current Balance:{" "}
              <Text strong>{currency(selectedCustomer.balance)}</Text>
            </Card>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleTransaction}
            >
              <Form.Item
                label="Transaction Amount"
                name="amount"
                rules={[
                  { required: true, message: "Enter amount" },
                  {
                    type: "number",
                    min: 0.01,
                    message: "Amount must be greater than zero",
                  },
                ]}
              >
                <InputNumber
                  style={{ width: "100%" }}
                  prefix="₹"
                  min={0.01}
                  precision={2}
                  placeholder="Enter amount"
                />
              </Form.Item>

              <Form.Item
                label="Description"
                name="description"
              >
                <Input placeholder="Enter transaction description" />
              </Form.Item>

              <Button
                block
                type="primary"
                htmlType="submit"
                danger={transactionType === "Debit"}
                loading={submitting}
              >
                Confirm {transactionType}
              </Button>
            </Form>
          </>
        )}
      </Modal>
    </Layout>
  );
}

export default EmployeeDashboard;
