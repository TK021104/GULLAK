
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Form,
  Input,
  Button,
  Card,
  Typography,
  message,
} from "antd";
import {
  UserOutlined,
  LockOutlined,
  BankOutlined,
} from "@ant-design/icons";
import api from "../../services/api";
import "./Login.css";

const { Title, Text } = Typography;

function Login() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);

  const [branding, setBranding] = useState({
    bankName: "GULLAK",
    tagline: "Little Savings. Big Dreams.",
    logo: "",
  });

  // Fetch bank branding from the backend
  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const response = await api.get("/management/branding");

        if (response.data.branding) {
          setBranding(response.data.branding);
        }
      } catch (error) {
        console.error("Unable to load bank branding:", error);
      }
    };

    fetchBranding();
  }, []);

  // Handle user login
  const handleLogin = async (values) => {
    try {
      setLoading(true);

      const response = await api.post("/auth/login", {
        email: values.email,
        password: values.password,
      });

      const { token, user } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      message.success("Login successful!");

      if (user.role === "admin") {
        navigate("/admin");
      } else if (user.role === "employee") {
        navigate("/employee");
      } else if (user.role === "customer") {
        navigate("/customer");
      }
    } catch (error) {
      message.error(
        error.response?.data?.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Card className="login-card" bordered={false}>

        {/* Bank Logo */}
        <div
          className="login-logo"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            marginBottom: 15,
          }}
        >
          {branding.logo ? (
            <img
              src={branding.logo}
              alt="GULLAK Logo"
              style={{
                width: 75,
                height: 75,
                objectFit: "contain",
              }}
            />
          ) : (
            <BankOutlined style={{ fontSize: 38 }} />
          )}
        </div>

        {/* Bank Name */}
        <Title
          level={2}
          style={{
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {branding.bankName || "GULLAK"}
        </Title>

        {/* Bank Tagline */}
        <Text
          type="secondary"
          style={{
            display: "block",
            textAlign: "center",
            marginBottom: 35,
          }}
        >
          {branding.tagline || ""}
        </Text>

        {/* Login Form */}
        <Form
          layout="vertical"
          onFinish={handleLogin}
          className="login-form"
        >
          <Form.Item
            name="email"
            label="Email Address"
            rules={[
              {
                required: true,
                message: "Enter your email",
              },
              {
                type: "email",
                message: "Enter a valid email",
              },
            ]}
          >
            <Input
              size="large"
              prefix={<UserOutlined />}
              placeholder="Enter your email"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Password"
            rules={[
              {
                required: true,
                message: "Enter your password",
              },
            ]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined />}
              placeholder="Enter your password"
            />
          </Form.Item>

          {/* Login Button */}
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
          >
            Login
          </Button>
        </Form>

      </Card>
    </div>
  );
}

export default Login;
