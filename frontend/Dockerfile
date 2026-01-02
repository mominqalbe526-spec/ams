# Step 1: Build the React App
FROM node:18-alpine as build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# ARGS receive karein gy docker-compose sy (IP address k liye)
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Production build banayen
RUN npm run build

# Step 2: Serve with Nginx (Lightweight & Fast)
FROM nginx:alpine

# Build folder ko Nginx k folder ma copy krain
COPY --from=build /app/dist /usr/share/nginx/html

# React Router k liye zaroori config (Ta k refresh krny pr 404 na aye)
RUN echo 'server { \
    listen 80; \
    location / { \
        root /usr/share/nginx/html; \
        index index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]