FROM node:22-alpine AS build
WORKDIR /source
COPY apps/web/package*.json apps/web/
RUN npm ci --prefix apps/web
COPY apps/web/ apps/web/
ENV VITE_API_URL=
RUN npm run build --prefix apps/web

FROM nginx:stable-alpine
COPY deploy/vps/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /source/apps/web/dist /usr/share/nginx/html
EXPOSE 80
