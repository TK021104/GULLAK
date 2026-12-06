
import { useEffect, useState } from "react";
import {
  Card,
  Table,
  Button,
  Input,
  Modal,
  Form,
  Tag,
  Space,
  Typography,
  Popconfirm,
  message,
  Row,
  Col,
  Statistic,
  Select,
} from "antd";

import {
  PlusOutlined,
  EditOutlined,
  ArrowLeftOutlined,
  UserOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const { Title, Text } = Typography;
const { Search } = Input;

function CustomerManagement() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [form] = Form.useForm();

  // Fetch customers from MongoDB
  const fetchCustomers = async () => {
    try {
      setLoading(true);

      const response = await api.get("/management/customers");

      setCustomers(response.data.customers || []);
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to fetch customers"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Format date for HTML date input
  const formatDate = (date) => {
    if (!date) return "";

    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    return value.toISOString().split("T")[0];
  };

  // Open create customer modal
  const handleAdd = () => {
    setEditingCustomer(null);
    form.resetFields();

    form.setFieldsValue({
      accountType: "Savings",
    });

    setModalOpen(true);
  };

  // Open edit customer modal
  const handleEdit = (customer) => {
    setEditingCustomer(customer);

    form.resetFields();

    form.setFieldsValue({
      name: customer.user?.name || "",
      email: customer.user?.email || "",
      phone: customer.phone || "",
      address: customer.address || "",
      dateOfBirth: formatDate(customer.dateOfBirth),
      accountType: customer.accountType || "Savings",
      status: customer.status || "Active",
    });

    setModalOpen(true);
  };

  // Create or update customer
  const handleSubmit = async (values) => {
    try {
      if (editingCustomer) {
        const updateData = {
          name: values.name,
          email: values.email,
          phone: values.phone,
          address: values.address,
          dateOfBirth: values.dateOfBirth,
          accountType: values.accountType,
          status: values.status,
        };

        await api.put(
          `/management/customers/${editingCustomer._id}`,
          updateData
        );

        message.success("Customer updated successfully.");
      } else {
        const createData = {
          name: values.name,
          email: values.email,
          phone: values.phone,
          address: values.address,
          dateOfBirth: values.dateOfBirth,
          accountType: values.accountType,
          password: values.password,
        };

        await api.post("/management/customers", createData);

        message.success(
          "Customer account created successfully. Login credentials will be sent by email."
        );
      }

      setModalOpen(false);
      form.resetFields();
      setEditingCustomer(null);

      await fetchCustomers();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to save customer"
      );
    }
  };

  // Update customer account status
  const handleStatusChange = async (customer, newStatus) => {
    try {
      await api.put(
        `/management/customers/${customer._id}`,
        {
          status: newStatus,
        }
      );

      message.success(
        `Customer account ${newStatus.toLowerCase()}.`
      );

      await fetchCustomers();
    } catch (error) {
      message.error(
        error.response?.data?.message ||
        "Unable to update account status"
      );
    }
  };

  // Permanently delete customer
  const handleDelete = async (customer) => {
    try {
      await api.delete(`/management/customers/${customer._id}`);

      message.success(
        "Customer permanently deleted. Transaction history preserved."
      );

      await fetchCustomers();
    } catch (error) {
      message.error(
        error.response?.data?.message || "Unable to delete customer"
      );
    }
  };

  // Search by customer name, email or account number
  const filteredCustomers = customers.filter((customer) => {
    const search = searchText.toLowerCase();

    return (
      customer.user?.name?.toLowerCase().includes(search) ||
      customer.user?.email?.toLowerCase().includes(search) ||
      customer.accountNumber?.toLowerCase().includes(search)
    );
  });

  const activeCount = customers.filter(
    (customer) => customer.status === "Active"
  ).length;

  const inactiveCount = customers.filter(
    (customer) => customer.status === "Inactive"
  ).length;

  const blockedCount = customers.filter(
    (customer) => customer.status === "Blocked"
  ).length;

  // Customer table columns
  const columns = [
    {
      title: "Sr. No.",
      key: "serial",
      width: 75,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Customer Name",
      key: "name",
      render: (_, customer) => customer.user?.name || "N/A",
    },
    {
      title: "Email",
      key: "email",
      render: (_, customer) => customer.user?.email || "N/A",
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
      render: (type) => <Tag color="blue">{type}</Tag>,
    },
    {
      title: "Balance",
      dataIndex: "balance",
      key: "balance",
      render: (balance) =>
        `₹${Number(balance || 0).toLocaleString("en-IN")}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const color = {
          Active: "success",
          Inactive: "default",
          Blocked: "error",
        };

        return (
          <Tag color={color[status] || "default"}>
            {status}
          </Tag>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 350,
      render: (_, customer) => (
        <Space size={6} wrap={false}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(customer)}
          >
            Edit
          </Button>

          <Select
            size="small"
            value={customer.status}
            style={{ width: 110 }}
            onChange={(status) =>
              handleStatusChange(customer, status)
            }
            options={[
              { value: "Active", label: "Active" },
              { value: "Inactive", label: "Inactive" },
              { value: "Blocked", label: "Blocked" },
            ]}
          />

          <Popconfirm
            title="Permanently delete this customer?"
            description="This cannot be undone. Previous transaction history will be preserved."
            onConfirm={() => handleDelete(customer)}
            okText="Delete permanently"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
          >
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f4f6fa",
        padding: 30,
      }}
    >
      {/* Page Header */}
      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 25 }}
      >
        <div>
          <Title level={2} style={{ margin: 0 }}>
            Customer Management
          </Title>

          <Text type="secondary">
            Manage customer profiles and bank accounts.
          </Text>
        </div>

        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate("/admin")}
          >
            Dashboard
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            Add Customer
          </Button>
        </Space>
      </Row>

      {/* Customer Statistics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Customers"
              value={customers.length}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Active Accounts"
              value={activeCount}
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Inactive Accounts"
              value={inactiveCount}
              valueStyle={{ color: "#64748b" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Blocked Accounts"
              value={blockedCount}
              valueStyle={{ color: "#dc2626" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Customer Table */}
      <Card
        title="All Customers"
        extra={
          <Search
            placeholder="Search name, email or account number"
            allowClear
            onChange={(event) =>
              setSearchText(event.target.value)
            }
            style={{ width: 280 }}
          />
        }
      >
        <Table
          columns={columns}
          dataSource={filteredCustomers}
          rowKey="_id"
          loading={loading}
          pagination={{
            pageSize: 8,
            showSizeChanger: true,
          }}
          scroll={{ x: 1250 }}
          locale={{
            emptyText: "No customers found",
          }}
        />
      </Card>

      {/* Add / Edit Customer Modal */}
      <Modal
        title={
          editingCustomer ? "Edit Customer" : "Add New Customer"
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
          setEditingCustomer(null);
        }}
        onOk={() => form.submit()}
        okText={
          editingCustomer ? "Update Customer" : "Create Customer"
        }
        width={600}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="Customer Full Name"
            name="name"
            rules={[
              {
                required: true,
                message: "Enter customer name",
              },
              {
                min: 2,
                message: "Name must have at least 2 characters",
              },
            ]}
          >
            <Input placeholder="Enter full name" />
          </Form.Item>

          <Form.Item
            label="Email Address"
            name="email"
            rules={[
              {
                required: true,
                message: "Enter email address",
              },
              {
                type: "email",
                message: "Enter a valid email",
              },
            ]}
          >
            <Input placeholder="customer@example.com" />
          </Form.Item>

          {!editingCustomer && (
            <Form.Item
              label="Password"
              name="password"
              rules={[
                {
                  required: true,
                  message: "Enter customer password",
                },
                {
                  min: 8,
                  message: "Password must contain at least 8 characters",
                },
              ]}
            >
              <Input.Password placeholder="Enter customer password" />
            </Form.Item>
          )}

          <Form.Item
            label="Phone Number"
            name="phone"
            rules={[
              {
                required: true,
                message: "Enter phone number",
              },
            ]}
          >
            <Input placeholder="Enter phone number" />
          </Form.Item>

          <Form.Item
            label="Address"
            name="address"
            rules={[
              {
                required: true,
                message: "Enter customer address",
              },
            ]}
          >
            <Input.TextArea
              rows={2}
              placeholder="Enter complete address"
            />
          </Form.Item>

          <Form.Item
            label="Date of Birth"
            name="dateOfBirth"
            rules={[
              {
                required: true,
                message: "Select date of birth",
              },
            ]}
          >
            <Input type="date" />
          </Form.Item>

          <Form.Item
            label="Account Type"
            name="accountType"
            rules={[
              {
                required: true,
                message: "Select account type",
              },
            ]}
          >
            <Select
              options={[
                { value: "Savings", label: "Savings Account" },
                { value: "Current", label: "Current Account" },
              ]}
            />
          </Form.Item>

          {editingCustomer && (
            <Form.Item
              label="Account Status"
              name="status"
              rules={[{ required: true }]}
            >
              <Select
                options={[
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                  { value: "Blocked", label: "Blocked" },
                ]}
              />
            </Form.Item>
          )}

          {!editingCustomer && (
            <Text type="secondary">
              The account number will be generated automatically.
              Login credentials will be sent to the email address provided.
            </Text>
          )}
        </Form>
      </Modal>
    </div>
  );
}

export default CustomerManagement;
